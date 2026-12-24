/**
 * autoBackupDb.js
 * IndexedDB ベースの自動バックアップ専用ユーティリティ
 * - 1セッション1枠上書き（sessionId をキーとして upsert）
 * - 最大5枠ローテーション（savedAt が古い枠から自動削除）
 * - 軽量サマリー（summaries ストア）と大容量本体（payloads ストア）の分離保存・分離取得
 * - シークレットモード等 IndexedDB 非対応環境でもクラッシュしないエラー耐性
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AutoBackupDB = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_DB_NAME = 'AntigravityPDFEditorAutoBackupDB';
  const DB_VERSION = 1;
  const SUMMARY_STORE = 'summaries';
  const PAYLOAD_STORE = 'payloads';
  const DEFAULT_MAX_SLOTS = 5;

  let cachedDbPromise = null;
  let activeDbName = DEFAULT_DB_NAME;

  function getIndexedDB() {
    try {
      if (typeof indexedDB !== 'undefined' && indexedDB) {
        return indexedDB;
      }
    } catch (_) {
      // SecurityError in restricted environments
    }
    return null;
  }

  function isSupported() {
    return getIndexedDB() !== null;
  }

  function resetConnection() {
    if (cachedDbPromise) {
      cachedDbPromise.then(function (db) {
        try {
          if (db && typeof db.close === 'function') db.close();
        } catch (_) {}
      }).catch(function () {});
      cachedDbPromise = null;
    }
  }

  function configure(options) {
    if (options && typeof options.dbName === 'string' && options.dbName.trim()) {
      if (activeDbName !== options.dbName.trim()) {
        resetConnection();
        activeDbName = options.dbName.trim();
      }
    }
  }

  function openDb() {
    const idb = getIndexedDB();
    if (!idb) {
      return Promise.reject(new Error('IndexedDB is not available in this environment.'));
    }

    if (cachedDbPromise) {
      return cachedDbPromise;
    }

    cachedDbPromise = new Promise(function (resolve, reject) {
      let req;
      try {
        req = idb.open(activeDbName, DB_VERSION);
      } catch (err) {
        cachedDbPromise = null;
        reject(err);
        return;
      }

      req.onupgradeneeded = function (event) {
        try {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(SUMMARY_STORE)) {
            const summaryStore = db.createObjectStore(SUMMARY_STORE, { keyPath: 'id' });
            summaryStore.createIndex('savedAt', 'savedAt', { unique: false });
          }
          if (!db.objectStoreNames.contains(PAYLOAD_STORE)) {
            db.createObjectStore(PAYLOAD_STORE, { keyPath: 'id' });
          }
        } catch (err) {
          cachedDbPromise = null;
          reject(err);
        }
      };

      req.onsuccess = function (event) {
        const db = event.target.result;
        db.onversionchange = function () {
          try { db.close(); } catch (_) {}
          cachedDbPromise = null;
        };
        db.onclose = function () {
          cachedDbPromise = null;
        };
        resolve(db);
      };

      req.onerror = function () {
        cachedDbPromise = null;
        reject(req.error || new Error('Failed to open IndexedDB.'));
      };

      req.onblocked = function () {
        cachedDbPromise = null;
        reject(new Error('IndexedDB open request was blocked.'));
      };
    });

    return cachedDbPromise;
  }

  function requestToPromise(request) {
    return new Promise(function (resolve, reject) {
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error || new Error('IndexedDB request failed.')); };
    });
  }

  function transactionDone(tx) {
    return new Promise(function (resolve, reject) {
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error || new Error('IndexedDB transaction failed.')); };
      tx.onabort = function () { reject(tx.error || new Error('IndexedDB transaction aborted.')); };
    });
  }

  /**
   * 1セッション1枠上書き保存 + 最大枠数（既定5枠）超過時の古い枠自動削除
   * @param {Object} summary - 軽量サマリー { id, name, savedAt, trigger, pageCount, fileCount, annotationCount }
   * @param {Object} payload - 復元用プロジェクトデータ本体
   * @param {number} [maxSlots=5] - 最大保持枠数
   * @returns {Promise<{ savedSummary: Object, deletedIds: string[] }>}
   */
  async function saveBackup(summary, payload, maxSlots) {
    const limit = (typeof maxSlots === 'number' && maxSlots >= 1) ? Math.floor(maxSlots) : DEFAULT_MAX_SLOTS;
    if (!summary || !summary.id) {
      throw new Error('Backup summary must include a valid id.');
    }

    const db = await openDb();
    const tx = db.transaction([SUMMARY_STORE, PAYLOAD_STORE], 'readwrite');
    const summaryStore = tx.objectStore(SUMMARY_STORE);
    const payloadStore = tx.objectStore(PAYLOAD_STORE);

    const normalizedSummary = {
      id: String(summary.id),
      name: String(summary.name || '新規ドキュメント'),
      savedAt: typeof summary.savedAt === 'number' ? summary.savedAt : Date.now(),
      trigger: String(summary.trigger || 'auto'),
      pageCount: Number(summary.pageCount || 0),
      fileCount: Number(summary.fileCount || 0),
      annotationCount: Number(summary.annotationCount || 0),
      approxSizeBytes: Number(summary.approxSizeBytes || 0)
    };

    const payloadRecord = {
      id: normalizedSummary.id,
      savedAt: normalizedSummary.savedAt,
      payload: payload
    };

    summaryStore.put(normalizedSummary);
    payloadStore.put(payloadRecord);

    const allSummaries = await requestToPromise(summaryStore.getAll());
    const deletedIds = [];

    if (Array.isArray(allSummaries) && allSummaries.length > limit) {
      // 今回保存した枠を除外したうえで savedAt 昇順（古い順）に並べて超過分を削除
      const candidates = allSummaries
        .filter(function (item) {
          return item && item.id && item.id !== normalizedSummary.id;
        })
        .sort(function (a, b) {
          return (a.savedAt || 0) - (b.savedAt || 0);
        });
      const overflowCount = allSummaries.length - limit;
      for (let i = 0; i < overflowCount && i < candidates.length; i++) {
        const victim = candidates[i];
        summaryStore.delete(victim.id);
        payloadStore.delete(victim.id);
        deletedIds.push(victim.id);
      }
    }

    await transactionDone(tx);
    return {
      savedSummary: normalizedSummary,
      deletedIds: deletedIds
    };
  }

  /**
   * 軽量サマリー一覧を savedAt 降順（新しい順）で取得
   * 重い本体データは一切読み込まない
   * @returns {Promise<Array<Object>>}
   */
  async function listBackupSummaries() {
    const db = await openDb();
    const tx = db.transaction([SUMMARY_STORE], 'readonly');
    const summaryStore = tx.objectStore(SUMMARY_STORE);
    const list = await requestToPromise(summaryStore.getAll());
    await transactionDone(tx);

    const sorted = Array.isArray(list) ? list.slice() : [];
    sorted.sort(function (a, b) {
      return (b.savedAt || 0) - (a.savedAt || 0);
    });
    return sorted;
  }

  /**
   * ID指定で重い本体データを読み込む（「復元」実行時のみ呼び出す）
   * @param {string} id
   * @returns {Promise<Object|null>}
   */
  async function getBackupPayload(id) {
    if (!id) return null;
    const db = await openDb();
    const tx = db.transaction([PAYLOAD_STORE], 'readonly');
    const payloadStore = tx.objectStore(PAYLOAD_STORE);
    const record = await requestToPromise(payloadStore.get(String(id)));
    await transactionDone(tx);
    return record ? record.payload : null;
  }

  /**
   * ID指定で1枠削除（サマリー・本体を同時削除）
   * @param {string} id
   * @returns {Promise<void>}
   */
  async function deleteBackup(id) {
    if (!id) return;
    const db = await openDb();
    const tx = db.transaction([SUMMARY_STORE, PAYLOAD_STORE], 'readwrite');
    tx.objectStore(SUMMARY_STORE).delete(String(id));
    tx.objectStore(PAYLOAD_STORE).delete(String(id));
    await transactionDone(tx);
  }

  /**
   * 最も古い枠（excludeId を除く）を1件削除（QuotaExceededError 時の自動リカバリ用）
   * @param {string} [excludeId]
   * @returns {Promise<string|null>} 削除した枠の id（対象なしなら null）
   */
  async function deleteOldestBackup(excludeId) {
    const list = await listBackupSummaries();
    const candidates = list
      .filter(function (item) {
        return item && item.id && item.id !== excludeId;
      })
      .sort(function (a, b) {
        return (a.savedAt || 0) - (b.savedAt || 0);
      });
    if (candidates.length === 0) return null;
    const oldestId = candidates[0].id;
    await deleteBackup(oldestId);
    return oldestId;
  }

  return {
    DEFAULT_MAX_SLOTS: DEFAULT_MAX_SLOTS,
    isSupported: isSupported,
    configure: configure,
    resetConnection: resetConnection,
    openDb: openDb,
    saveBackup: saveBackup,
    listBackupSummaries: listBackupSummaries,
    getBackupPayload: getBackupPayload,
    deleteBackup: deleteBackup,
    deleteOldestBackup: deleteOldestBackup
  };
});
