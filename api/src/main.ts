// =============================================================================
// Waltz - 家計簿API
// Google Apps Script Web App
// =============================================================================

const SHEET_NAME = '家計簿';
const CATEGORY_SHEET_NAME = 'カテゴリ';
const MEMBER_SHEET_NAME = 'メンバー';
const FIXED_COST_SHEET_NAME = '固定費';
const HEADERS: (keyof KakeiboRecord)[] = [
  'id', 'date', 'type', 'parentCategory', 'childCategory',
  'storeName', 'persons', 'amount', 'memo'
];
const CATEGORY_HEADERS: (keyof CategoryRecord)[] = [
  'id', 'type', 'parentCategory', 'childCategory'
];
const MEMBER_HEADERS: (keyof MemberRecord)[] = [
  'id', 'name'
];
const FIXED_COST_HEADERS: (keyof FixedCost)[] = [
  'id', 'name', 'type', 'parentCategory', 'childCategory',
  'storeName', 'persons', 'amount', 'day', 'memo'
];
/** JST（UTC+9）のオフセット。日本は夏時間がないため固定値で扱える */
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
/** 書き込みロックの最大待ち時間 */
const LOCK_TIMEOUT_MS = 10000;

// =============================================================================
// エントリーポイント
// =============================================================================

function doPost(e: GoogleAppsScript.Events.DoPost): GoogleAppsScript.Content.TextOutput {
  const startedAt = Date.now();
  const action = e.parameter.action as ActionType | undefined;
  try {
    const body = e.postData?.contents ? JSON.parse(e.postData.contents) : {};

    // 認証チェック
    const authError = authenticate(body.authId, body.authPassword);
    if (authError) {
      return jsonResponse({ success: false, error: authError });
    }

    let result: ApiResponse;

    switch (action) {
      case 'create':
        result = withWriteLock(() => handleCreate(body));
        break;
      case 'update':
        result = withWriteLock(() => handleUpdate(body));
        break;
      case 'delete':
        result = withWriteLock(() => handleDelete(body));
        break;
      case 'list':
        result = handleList(body);
        break;
      case 'categoryList':
        result = handleCategoryList();
        break;
      case 'memberList':
        result = handleMemberList();
        break;
      case 'fixedCostList':
        result = handleFixedCostList();
        break;
      case 'fixedCostCreate':
        result = withWriteLock(() => handleFixedCostCreate(body));
        break;
      case 'fixedCostUpdate':
        result = withWriteLock(() => handleFixedCostUpdate(body));
        break;
      case 'fixedCostDelete':
        result = withWriteLock(() => handleFixedCostDelete(body));
        break;
      default:
        result = { success: false, error: `不明なアクション: ${action}` };
    }

    // 実行ログ（「実行数」画面で確認できる）。認証情報を含むため body は出力しない
    console.log(JSON.stringify({ action, ms: Date.now() - startedAt, success: result.success, error: result.error }));
    return jsonResponse(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : '予期しないエラーが発生しました';
    console.error(JSON.stringify({ action, ms: Date.now() - startedAt, success: false, error: message }));
    return jsonResponse({ success: false, error: message });
  }
}

/**
 * 書き込み処理を排他実行する。
 * 行番号の検索から書き込みまでを1件ずつ順番に処理し、
 * 同時実行で別の行を書き換えてしまう事故を防ぐ。
 */
function withWriteLock<T>(handler: () => ApiResponse<T>): ApiResponse<T> {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_TIMEOUT_MS)) {
    return { success: false, error: '保存処理が混み合っています。少し待ってからもう一度保存してください' };
  }
  try {
    const result = handler();
    SpreadsheetApp.flush();
    return result;
  } finally {
    lock.releaseLock();
  }
}

// =============================================================================
// 認証
// =============================================================================

function authenticate(authId: string | undefined, authPassword: string | undefined): string | null {
  const props = PropertiesService.getScriptProperties();
  const storedId = props.getProperty('AUTH_ID');
  const storedPassword = props.getProperty('AUTH_PASSWORD');

  if (!storedId || !storedPassword) {
    // 認証情報が未設定の場合は認証をスキップ（初期セットアップ用）
    return null;
  }

  if (!authId || !authPassword) {
    return '認証エラー: authId と authPassword は必須です';
  }

  if (authId !== storedId || authPassword !== storedPassword) {
    return '認証エラー: ID またはパスワードが正しくありません';
  }

  return null;
}

// =============================================================================
// アクションハンドラー
// =============================================================================

function handleCreate(body: CreateRequest): ApiResponse<KakeiboRecord> {
  const validation = validateCreateRequest(body);
  if (validation) {
    return { success: false, error: validation };
  }

  const id = generateUUID();
  const record: KakeiboRecord = {
    id,
    date: body.date,
    type: body.type,
    parentCategory: body.parentCategory,
    childCategory: body.childCategory || '',
    storeName: body.storeName || '',
    persons: body.persons || [],
    amount: body.amount,
    memo: body.memo || '',
  };

  const sheet = getSheet();
  sheet.appendRow(recordToRow(record));

  return { success: true, data: record };
}

function handleUpdate(body: UpdateRequest): ApiResponse<KakeiboRecord> {
  if (!body.id) {
    return { success: false, error: 'id は必須です' };
  }

  const sheet = getSheet();
  const rowIndex = findRowIndexById(sheet, body.id);
  if (rowIndex === -1) {
    return { success: false, error: `id: ${body.id} のレコードが見つかりません` };
  }

  const existing = rowToRecord(sheet.getRange(rowIndex, 1, 1, HEADERS.length).getValues()[0]);

  const updated: KakeiboRecord = {
    id: existing.id,
    date: body.date ?? existing.date,
    type: body.type ?? existing.type,
    parentCategory: body.parentCategory ?? existing.parentCategory,
    childCategory: body.childCategory ?? existing.childCategory,
    storeName: body.storeName ?? existing.storeName,
    persons: body.persons ?? existing.persons,
    amount: body.amount ?? existing.amount,
    memo: body.memo ?? existing.memo,
  };

  const validation = validateRecord(updated);
  if (validation) {
    return { success: false, error: validation };
  }

  sheet.getRange(rowIndex, 1, 1, HEADERS.length).setValues([recordToRow(updated)]);

  return { success: true, data: updated };
}

function handleDelete(body: DeleteRequest): ApiResponse<{ id: string }> {
  if (!body.id) {
    return { success: false, error: 'id は必須です' };
  }

  const sheet = getSheet();
  const rowIndex = findRowIndexById(sheet, body.id);
  if (rowIndex === -1) {
    return { success: false, error: `id: ${body.id} のレコードが見つかりません` };
  }

  sheet.deleteRow(rowIndex);

  return { success: true, data: { id: body.id } };
}

function handleList(body: ListRequest): ApiResponse<KakeiboRecord[]> {
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();

  if (lastRow <= 1) {
    return { success: true, data: [] };
  }

  const dataRange = sheet.getRange(2, 1, lastRow - 1, HEADERS.length);
  const rows = dataRange.getValues();

  let records = rows.map(rowToRecord);

  if (body.startDate) {
    records = records.filter(r => r.date >= body.startDate!);
  }
  if (body.endDate) {
    records = records.filter(r => r.date <= body.endDate!);
  }

  // 日付の降順でソート
  records.sort((a, b) => b.date.localeCompare(a.date));

  return { success: true, data: records };
}

// =============================================================================
// カテゴリハンドラー
// =============================================================================

function handleCategoryList(): ApiResponse<CategoryRecord[]> {
  const sheet = getCategorySheet();
  if (!sheet) {
    return { success: true, data: [] };
  }

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { success: true, data: [] };
  }

  const rows = sheet.getRange(2, 1, lastRow - 1, CATEGORY_HEADERS.length).getValues();
  const categories: CategoryRecord[] = rows.map(row => ({
    id: String(row[0]),
    type: String(row[1]) as TransactionType,
    parentCategory: String(row[2]),
    childCategory: String(row[3]),
  }));

  return { success: true, data: categories };
}

// =============================================================================
// メンバーハンドラー
// =============================================================================

function handleMemberList(): ApiResponse<MemberRecord[]> {
  const sheet = getMemberSheet();
  if (!sheet) {
    return { success: true, data: [] };
  }

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { success: true, data: [] };
  }

  const rows = sheet.getRange(2, 1, lastRow - 1, MEMBER_HEADERS.length).getValues();
  const members: MemberRecord[] = rows.map(row => ({
    id: String(row[0]),
    name: String(row[1]),
  }));

  return { success: true, data: members };
}

// =============================================================================
// 固定費ハンドラー
// =============================================================================

function handleFixedCostList(): ApiResponse<FixedCost[]> {
  // 既存のスプレッドシートに後から足すシートのため、未作成でも空配列を返す
  const sheet = getFixedCostSheet();
  if (!sheet) {
    return { success: true, data: [] };
  }

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { success: true, data: [] };
  }

  const rows = sheet.getRange(2, 1, lastRow - 1, FIXED_COST_HEADERS.length).getValues();
  // シートの並び順のまま返す。id が空の行（空行など）は読み飛ばす
  const fixedCosts = rows
    .filter(row => String(row[0]) !== '')
    .map(rowToFixedCost);

  return { success: true, data: fixedCosts };
}

function handleFixedCostCreate(body: FixedCostCreateRequest): ApiResponse<FixedCost> {
  const fixedCost: FixedCost = {
    id: generateUUID(),
    name: body.name,
    type: body.type,
    parentCategory: body.parentCategory,
    childCategory: body.childCategory,
    storeName: body.storeName || '',
    persons: body.persons || [],
    amount: body.amount,
    day: body.day,
    memo: body.memo || '',
  };

  const validation = validateFixedCost(fixedCost);
  if (validation) {
    return { success: false, error: validation };
  }

  const sheet = getFixedCostSheetOrThrow();
  sheet.appendRow(fixedCostToRow(fixedCost));

  return { success: true, data: fixedCost };
}

function handleFixedCostUpdate(body: FixedCostUpdateRequest): ApiResponse<FixedCost> {
  if (!body.id) {
    return { success: false, error: 'id は必須です' };
  }

  const sheet = getFixedCostSheetOrThrow();
  const rowIndex = findRowIndexById(sheet, body.id);
  if (rowIndex === -1) {
    return { success: false, error: `id: ${body.id} の固定費が見つかりません` };
  }

  const existing = rowToFixedCost(sheet.getRange(rowIndex, 1, 1, FIXED_COST_HEADERS.length).getValues()[0]);

  const updated: FixedCost = {
    id: existing.id,
    name: body.name ?? existing.name,
    type: body.type ?? existing.type,
    parentCategory: body.parentCategory ?? existing.parentCategory,
    childCategory: body.childCategory ?? existing.childCategory,
    storeName: body.storeName ?? existing.storeName,
    persons: body.persons ?? existing.persons,
    amount: body.amount ?? existing.amount,
    day: body.day ?? existing.day,
    memo: body.memo ?? existing.memo,
  };

  const validation = validateFixedCost(updated);
  if (validation) {
    return { success: false, error: validation };
  }

  sheet.getRange(rowIndex, 1, 1, FIXED_COST_HEADERS.length).setValues([fixedCostToRow(updated)]);

  return { success: true, data: updated };
}

function handleFixedCostDelete(body: DeleteRequest): ApiResponse<{ id: string }> {
  if (!body.id) {
    return { success: false, error: 'id は必須です' };
  }

  const sheet = getFixedCostSheetOrThrow();
  const rowIndex = findRowIndexById(sheet, body.id);
  if (rowIndex === -1) {
    return { success: false, error: `id: ${body.id} の固定費が見つかりません` };
  }

  sheet.deleteRow(rowIndex);

  return { success: true, data: { id: body.id } };
}

// =============================================================================
// バリデーション
// =============================================================================

function validateCreateRequest(body: CreateRequest): string | null {
  if (!body.date) return 'date は必須です';
  if (!body.type) return 'type は必須です';
  if (!body.parentCategory) return 'parentCategory は必須です';
  if (body.amount === undefined || body.amount === null) return 'amount は必須です';

  return validateRecord({ id: 'temp', ...body } as KakeiboRecord);
}

function validateRecord(record: KakeiboRecord): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(record.date)) {
    return 'date は yyyy-MM-dd 形式で指定してください';
  }

  if (record.type !== 'income' && record.type !== 'expense') {
    return 'type は income または expense を指定してください';
  }

  if (typeof record.amount !== 'number' || !isFinite(record.amount)
    || Math.floor(record.amount) !== record.amount || record.amount < 0) {
    return 'amount は0以上の整数を指定してください';
  }

  return null;
}

function validateFixedCost(fixedCost: FixedCost): string | null {
  if (typeof fixedCost.name !== 'string' || fixedCost.name.trim() === '') return 'name は必須です';
  if (!fixedCost.type) return 'type は必須です';
  if (fixedCost.type !== 'income' && fixedCost.type !== 'expense') {
    return 'type は income または expense を指定してください';
  }
  if (typeof fixedCost.parentCategory !== 'string' || fixedCost.parentCategory.trim() === '') {
    return 'parentCategory は必須です';
  }
  if (typeof fixedCost.childCategory !== 'string' || fixedCost.childCategory.trim() === '') {
    return 'childCategory は必須です';
  }
  if (fixedCost.amount === undefined || fixedCost.amount === null) return 'amount は必須です';
  if (typeof fixedCost.amount !== 'number' || !isFinite(fixedCost.amount)
    || Math.floor(fixedCost.amount) !== fixedCost.amount || fixedCost.amount < 0) {
    return 'amount は0以上の整数を指定してください';
  }
  if (fixedCost.day === undefined || fixedCost.day === null) return 'day は必須です';
  if (typeof fixedCost.day !== 'number' || Math.floor(fixedCost.day) !== fixedCost.day
    || fixedCost.day < 1 || fixedCost.day > 31) {
    return 'day は1〜31の整数を指定してください';
  }
  if (!Array.isArray(fixedCost.persons)) return 'persons は配列で指定してください';

  return null;
}

// =============================================================================
// 初期化
// =============================================================================

/**
 * スプレッドシートの初期セットアップ。
 * GAS エディタから手動実行してください。
 * シート（家計簿・カテゴリ・メンバー・固定費）とヘッダー行を作成します。
 * 既存のシートがある場合はスキップするため、何度実行しても安全です。
 * 後から増えたシート（固定費など）を既存のスプレッドシートに足すときも、これを実行します。
 */
function initializeSpreadsheet(): void {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const sheets: { name: string; headers: string[] }[] = [
    { name: SHEET_NAME, headers: [...HEADERS] },
    { name: CATEGORY_SHEET_NAME, headers: [...CATEGORY_HEADERS] },
    { name: MEMBER_SHEET_NAME, headers: [...MEMBER_HEADERS] },
    { name: FIXED_COST_SHEET_NAME, headers: [...FIXED_COST_HEADERS] },
  ];

  const results: string[] = [];

  for (const { name, headers } of sheets) {
    const existing = ss.getSheetByName(name);
    if (existing) {
      results.push(`✓「${name}」シートは既に存在します（スキップ）`);
      continue;
    }

    const sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

    // ヘッダー行の書式設定
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#f3f3f3');

    // 1行目を固定
    sheet.setFrozenRows(1);

    results.push(`✅「${name}」シートを作成しました`);
  }

  // デフォルトの「シート1」を削除（初期セットアップ時のみ）。
  // シート追加のために再実行されることがあるため、中身が空のときだけ削除する
  const defaultSheet = ss.getSheetByName('シート1');
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet);
    results.push('🗑️ デフォルトの「シート1」を削除しました');
  }

  const message = results.join('\n');
  Logger.log(message);
  SpreadsheetApp.getUi().alert('初期セットアップ完了', message, SpreadsheetApp.getUi().ButtonSet.OK);
}

// =============================================================================
// ユーティリティ
// =============================================================================

function getSheet(): GoogleAppsScript.Spreadsheet.Sheet {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    throw new Error(`「${SHEET_NAME}」シートが見つかりません。GAS エディタから initializeSpreadsheet() を実行してください。`);
  }

  return sheet;
}

function getCategorySheet(): GoogleAppsScript.Spreadsheet.Sheet | null {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(CATEGORY_SHEET_NAME);
}

function getMemberSheet(): GoogleAppsScript.Spreadsheet.Sheet | null {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(MEMBER_SHEET_NAME);
}

function getFixedCostSheet(): GoogleAppsScript.Spreadsheet.Sheet | null {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(FIXED_COST_SHEET_NAME);
}

/** 変更系で使う。シートが無ければ作成手順を案内するエラーにする */
function getFixedCostSheetOrThrow(): GoogleAppsScript.Spreadsheet.Sheet {
  const sheet = getFixedCostSheet();

  if (!sheet) {
    throw new Error(`「${FIXED_COST_SHEET_NAME}」シートが見つかりません。GAS エディタから initializeSpreadsheet() を実行してください。`);
  }

  return sheet;
}

function findRowIndexById(sheet: GoogleAppsScript.Spreadsheet.Sheet, id: string): number {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;

  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (ids[i][0] === id) {
      return i + 2; // ヘッダー行分+1、0-based→1-basedで+1
    }
  }
  return -1;
}

function recordToRow(record: KakeiboRecord): unknown[] {
  return [
    record.id,
    record.date,
    record.type,
    record.parentCategory,
    record.childCategory,
    record.storeName,
    Array.isArray(record.persons) ? record.persons.join(',') : record.persons,
    record.amount,
    record.memo,
  ];
}

function rowToRecord(row: unknown[]): KakeiboRecord {
  return {
    id: String(row[0]),
    date: formatDate(row[1]),
    type: String(row[2]) as TransactionType,
    parentCategory: String(row[3]),
    childCategory: String(row[4]),
    storeName: String(row[5]),
    persons: String(row[6]).split(',').filter(p => p.trim() !== ''),
    amount: Number(row[7]),
    memo: String(row[8]),
  };
}

function fixedCostToRow(fixedCost: FixedCost): unknown[] {
  return [
    fixedCost.id,
    fixedCost.name,
    fixedCost.type,
    fixedCost.parentCategory,
    fixedCost.childCategory,
    fixedCost.storeName,
    Array.isArray(fixedCost.persons) ? fixedCost.persons.join(',') : fixedCost.persons,
    fixedCost.amount,
    fixedCost.day,
    fixedCost.memo,
  ];
}

function rowToFixedCost(row: unknown[]): FixedCost {
  return {
    id: String(row[0]),
    name: String(row[1]),
    type: String(row[2]) as TransactionType,
    parentCategory: String(row[3]),
    childCategory: String(row[4]),
    storeName: String(row[5]),
    persons: String(row[6]).split(',').filter(p => p.trim() !== ''),
    amount: Number(row[7]),
    day: Number(row[8]),
    memo: String(row[9]),
  };
}

function formatDate(value: unknown): string {
  if (value instanceof Date) {
    // +9時間して UTC として年月日を取り出すと JST の日付になる。
    // Utilities.formatDate は全行で呼ぶと遅いため純 JS で計算する
    const jst = new Date(value.getTime() + JST_OFFSET_MS);
    const y = jst.getUTCFullYear();
    const m = String(jst.getUTCMonth() + 1).padStart(2, '0');
    const d = String(jst.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(value);
}

function generateUUID(): string {
  return Utilities.getUuid();
}

function jsonResponse(data: ApiResponse): GoogleAppsScript.Content.TextOutput {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
