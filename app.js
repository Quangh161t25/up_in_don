const CONFIG = {
    appName: "Ứng dụng Dữ liệu",
    spreadsheetId: "1AGe4sS5kL2HVQMwgDlxN5asw2LpYZp-f4XcgFttCOnk",
    serviceAccountEmail: "test-gia-ason@api-test-sheet-161.iam.gserviceaccount.com",
    privateKey: `-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC3NN84hLTkQPZd
Lj7niXZTICq7nHsuTn3J6r2Paq12m70/lYSmrwh1i0EStr9bO19QM8cevGlslwGr
WSVOLJlc6+w1HGPKvRXtA41kYV9MYIvpzIPQtkFE7Hxq71QyBARcv39Lfzze6Ioj
3G8VBvAKFLAnCUr97GHRv+KbCTFxPZupd3PEB+xS5ZUlzdBCEZvDid3iXaaEJJ+l
Td1apAGQHjtnDTLOkiTa8zf7X5ebALwnI9MziOdN8VyprHXGhkachPbKyrG0QwEs
2jtiI6Y5ULsBPjNefoavH8MKU5DEAT9h0fZ7KfsKYVMDuXqmEKBs0D3B4Z6aDZQW
wT2dDRZDAgMBAAECggEAEIuVoSzZVuFhaz1GI9ji0IacjvO50cIq7M8Zrj4/F756
Ew6PIhKENafAb7U4INm2AnzUMO8CqL9Jpxs85qUM3W4JysSByqLUiRW2184amIyb
j7jCXfLBTQn8AbHgrUepl5d/vBmFYMgon/mqjbNiGDb4FZgEQSkie5o6fi/dWp5d
NahbZl+WTOB/znhAfKh/zferHNxldR/ERmwOubZUerkqysWiBigc3ovpLSUof9ur
z3hNPPp0CKQjF40xuQc6FYTHUHMLuMvp78PXuc/mYqQmZ8VOGhU+faGtZ4m+QJly
dF5dS8U5cwKEF+ptuAUiWSahn6INb9yKn3+FcsW0UQKBgQDb8N4eWFvbgpRo/vxo
wBN2u2TWubj6clcrq/1a+VR0njC28Can0ogJHhrFhPxVs5D/rugs3HlbyAXJFptY
V0DZPCwBxGU5P5RbGjXWWEUXjp4ISKQD8WKfVlXNr79TqLdOg2NZBYQAi06Cpo/T
PV9l7LSG2Tj/9WdvD7W2wvrpaQKBgQDVPjpJN6xh7+sHtSU0mjKvrqigpHbuSQ/o
XpUaWSIpJffm5QpFPAOcTT5mHZCyllicJQIrfPSY+sH8n+sF03CUqVkV4Q2UqfOf
pFaLDB4P6SQ8iesZyF4VKFrj/cAvRJmp0e5W/DRnFkoEp+8c+nrru2+Dzm9kb7Uq
0CiltqYAywKBgBtcfrV1to+7Ue0x84KwintV2rifyDRX7yI+tjkQFYKgf1zyyUxN
c6D2vsvdvGqI+TvlrXqPPwW8/4NBrbeyux2LT8o0fYc+sp0WyKXOu2Gv21caelUH
PYam/eultn6Y2Z0J2V0kw4Qx0GWOhQv5cZnDdb3k3iNxixmU8b03ynEpAoGBAKEA
7O0fNe50QRZ+tOq0ihSPYQ55XrqnO3WNBDLynZJH8pbI1CpWF7vJrpVXOUs9rQWo
A61mGR/wJMtiywaJEHWOL48PbzuR3jno0NcHfSMyOoPi9jlvSWncIFQH4TVPLF5F
/Rh8L+ytrZE6YpWUoX6e9KGmGgDRPw5mQGpuL4RlAoGADe9n080SXlsUk4nHVjUz
Efv7EBoBkgOpqb9T1foRfJl46NxmmTOYV3iGIhjwcDskEg284k4iq/gH6EEFyEBc
Vz13jzB1nBgjfezFesVQz7bA/+Wik6HZtxAxVg38BKMt+Q1tYw9wOjbGPqOn++VC
sR2Sh8e3h3Knd6j1tceRIFU=
-----END PRIVATE KEY-----`,
    tokenUrl: "https://oauth2.googleapis.com/token",
    modules: {
        data: {
            label: "Up Đơn",
            icon: "upload-cloud",
            headers: ["ngay", "san", "khung_h", "gian", "file_pdf", "xac_nhan"],
            numericHeaders: []
        }
    }
};

const MODULE_STORAGE_KEY = "kieuDucActiveModule";
const MODULE_ORDER = ["data"];

let accessToken = null;
let tokenExpiry = 0;
let spreadsheetSheets = new Map();
let currentModule = "data";
let allData = [];
let filteredData = [];
let currentPage = 1;
let rowsPerPage = 150;
let moduleLoadSeq = 0;
let selectedSheetRows = new Set();

function getModuleConfig(moduleName = currentModule) {
    return CONFIG.modules[moduleName] || Object.values(CONFIG.modules)[0] || {};
}

function getHeaders(moduleName = currentModule) {
    return getModuleConfig(moduleName).headers || [];
}

async function getAccessToken() {
    if (accessToken && Date.now() < tokenExpiry - 300000) return accessToken;
    const header = { alg: "RS256", typ: "JWT" };
    const now = Math.floor(Date.now() / 1000);
    const payload = {
        iss: CONFIG.serviceAccountEmail,
        scope: "https://www.googleapis.com/auth/spreadsheets",
        aud: CONFIG.tokenUrl,
        exp: now + 3600,
        iat: now
    };
    const jwt = KJUR.jws.JWS.sign("RS256", JSON.stringify(header), JSON.stringify(payload), CONFIG.privateKey);
    const res = await fetch(CONFIG.tokenUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error_description || data.error || "Không lấy được quyền truy cập Google Sheets.");
    accessToken = data.access_token;
    tokenExpiry = Date.now() + (data.expires_in * 1000);
    return accessToken;
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function escapeJsString(value) {
    return String(value ?? "")
        .replace(/\\/g, "\\\\")
        .replace(/'/g, "\\'")
        .replace(/\r/g, "\\r")
        .replace(/\n/g, "\\n");
}

function colName(index) {
    let name = "";
    let num = index + 1;
    while (num > 0) {
        const rem = (num - 1) % 26;
        name = String.fromCharCode(65 + rem) + name;
        num = Math.floor((num - 1) / 26);
    }
    return name;
}

function quoteSheetName(name) {
    return `'${String(name).replace(/'/g, "''")}'`;
}

function showLoading(_message = "Đang tải dữ liệu...") {
    document.body.classList.add("is-busy");
}

function hideLoading() {
    document.body.classList.remove("is-busy");
}

function parseMoney(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : 0;
    const raw = String(value ?? "").trim();
    if (!raw) return 0;
    const normalized = raw.replace(/\s/g, "").replace(/[^\d,.-]/g, "");
    if (!normalized) return 0;
    if (normalized.includes(",") && normalized.includes(".")) {
        return Number(normalized.lastIndexOf(",") > normalized.lastIndexOf(".")
            ? normalized.replace(/\./g, "").replace(",", ".")
            : normalized.replace(/,/g, "")) || 0;
    }
    if (/^-?\d{1,3}([.,]\d{3})+$/.test(normalized)) return Number(normalized.replace(/[.,]/g, "")) || 0;
    return Number(normalized.replace(",", ".")) || 0;
}

function formatDisplayNumber(value) {
    const raw = String(value ?? "").trim();
    if (!raw) return "";
    return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(parseMoney(raw));
}

function isNumericHeader(header) {
    return (getModuleConfig().numericHeaders || []).includes(header);
}

function normalizeRow(row) {
    return getHeaders().map((header, index) => {
        const value = String(row?.[index] ?? "").trim();
        return isNumericHeader(header) && value ? parseMoney(value) : value;
    });
}

function getRowId(row) {
    return String(row?.[0] || "").trim();
}

function generateNextId(extraIds = []) {
    const ids = [...allData.map(getRowId), ...extraIds].filter(Boolean);
    const numericIds = ids.map(id => Number(id)).filter(Number.isFinite);
    if (numericIds.length === ids.length && numericIds.length) return String(Math.max(...numericIds) + 1);
    const now = new Date();
    const stamp = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
        String(now.getHours()).padStart(2, "0"),
        String(now.getMinutes()).padStart(2, "0"),
        String(now.getSeconds()).padStart(2, "0")
    ].join("");
    let candidate = `${currentModule}-${stamp}`;
    let suffix = 1;
    while (ids.includes(candidate)) {
        suffix += 1;
        candidate = `${currentModule}-${stamp}-${suffix}`;
    }
    return candidate;
}

function randomCode(length = 10) {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let value = "";
    for (let index = 0; index < length; index += 1) {
        value += chars[Math.floor(Math.random() * chars.length)];
    }
    return value;
}

function getHeaderIndex(header, moduleName = currentModule) {
    return getHeaders(moduleName).indexOf(header);
}

async function sheetsFetch(path, options = {}) {
    const token = await getAccessToken();
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.spreadsheetId}${path}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...(options.headers || {})
        }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error?.message || "Lỗi Google Sheets API.");
    return data;
}

async function loadSpreadsheetSheets() {
    const data = await sheetsFetch("?fields=sheets.properties");
    spreadsheetSheets = new Map((data.sheets || []).map(sheet => [
        sheet.properties.title,
        {
            sheetId: sheet.properties.sheetId,
            title: sheet.properties.title
        }
    ]));
}

async function batchUpdate(requests) {
    return sheetsFetch(":batchUpdate", {
        method: "POST",
        body: JSON.stringify({ requests })
    });
}

async function ensureModuleSheet(moduleName = currentModule) {
    if (!spreadsheetSheets.size) await loadSpreadsheetSheets();
    if (!spreadsheetSheets.has(moduleName)) {
        await batchUpdate([{ addSheet: { properties: { title: moduleName } } }]);
        await loadSpreadsheetSheets();
    }
    await ensureModuleHeaders(moduleName);
}

async function ensureModuleHeaders(moduleName = currentModule) {
    const expectedHeaders = getHeaders(moduleName);
    if (!expectedHeaders.length) return;
    const range = `${quoteSheetName(moduleName)}!A1:${colName(expectedHeaders.length - 1)}1`;
    const data = await sheetsFetch(`/values/${encodeURIComponent(range)}`);
    const currentHeaders = data.values?.[0] || [];
    const needsHeader = expectedHeaders.some((header, index) => String(currentHeaders[index] || "").trim() !== header);
    if (!needsHeader) return;
    if (currentHeaders.some(header => String(header || "").trim())) {
        const currentEndCol = colName(Math.max(currentHeaders.length, expectedHeaders.length) - 1);
        const oldDataRange = `${quoteSheetName(moduleName)}!A2:${currentEndCol}`;
        const oldData = await sheetsFetch(`/values/${encodeURIComponent(oldDataRange)}`);
        const oldHeaders = currentHeaders.map(header => String(header || "").trim());
        const remappedRows = (oldData.values || []).map(row => expectedHeaders.map(header => {
            const oldIndex = oldHeaders.indexOf(header);
            return oldIndex >= 0 ? row[oldIndex] ?? "" : "";
        }));
        await sheetsFetch(`/values/${encodeURIComponent(`${quoteSheetName(moduleName)}!A1:${currentEndCol}`)}:clear`, {
            method: "POST",
            body: JSON.stringify({})
        });
        await sheetsFetch(`/values/${encodeURIComponent(`${quoteSheetName(moduleName)}!A1`)}?valueInputOption=RAW`, {
            method: "PUT",
            body: JSON.stringify({ values: [expectedHeaders, ...remappedRows] })
        });
        return;
    }
    await sheetsFetch(`/values/${encodeURIComponent(range)}?valueInputOption=RAW`, {
        method: "PUT",
        body: JSON.stringify({ values: [expectedHeaders] })
    });
}

async function loadModuleRows(moduleName) {
    await ensureModuleSheet(moduleName);
    const headers = getHeaders(moduleName);
    if (!headers.length) return [];
    const range = `${quoteSheetName(moduleName)}!A2:${colName(headers.length - 1)}`;
    const data = await sheetsFetch(`/values/${encodeURIComponent(range)}`);
    return (data.values || []).map((row, index) => {
        const normalized = headers.map((_, cellIndex) => String(row[cellIndex] ?? ""));
        normalized._sheetRow = index + 2;
        return normalized;
    });
}

function renderTabs() {
    const tabs = document.getElementById("tabs");
    tabs.innerHTML = MODULE_ORDER
        .filter(moduleName => CONFIG.modules[moduleName] && !CONFIG.modules[moduleName].hidden)
        .map(moduleName => {
            const config = CONFIG.modules[moduleName];
            return `
        <button type="button" class="tab ${moduleName === currentModule ? "active" : ""}" onclick="switchModule('${escapeJsString(moduleName)}')">
            <i data-lucide="${escapeHtml(config.icon)}" style="width:18px;"></i>
            <span>${escapeHtml(config.label)}</span>
        </button>
    `;
        }).join("");
    lucide.createIcons();
}

function updateModuleTitle() {
    const sheetName = document.getElementById("sheetName");
    if (sheetName) sheetName.innerText = (getModuleConfig().label || "").toUpperCase();
}

function updateModuleActions() {
    const uploadBtn = document.getElementById("uploadBtn");
    const addBtn = document.getElementById("addBtn");
    const searchContainer = document.querySelector(".search-container");
    if (uploadBtn) uploadBtn.style.display = "flex";
    if (addBtn) addBtn.style.display = "flex";
    if (searchContainer) searchContainer.style.display = "block";
    updateBulkDeleteButton();
}

function canBulkSelectRows() {
    return true;
}

function clearSelectedRows() {
    selectedSheetRows.clear();
    updateBulkDeleteButton();
    const selectAll = document.getElementById("selectAllRows");
    if (selectAll) {
        selectAll.checked = false;
        selectAll.indeterminate = false;
    }
}

function updateBulkDeleteButton() {
    const btn = document.getElementById("bulkDeleteBtn");
    const show = canBulkSelectRows() && selectedSheetRows.size > 0;
    
    if (btn) {
        btn.style.display = show ? "flex" : "none";
        if (show) btn.innerHTML = `<i data-lucide="trash-2" style="width:18px;"></i> Xóa đã chọn (${selectedSheetRows.size})`;
    }
    
    if (show && window.lucide) lucide.createIcons();
}

function syncSelectAllCheckbox() {
    const selectAll = document.getElementById("selectAllRows");
    if (!selectAll) return;
    const selectableRows = filteredData.map(row => Number(row._sheetRow)).filter(Boolean);
    const checkedCount = selectableRows.filter(rowNum => selectedSheetRows.has(rowNum)).length;
    selectAll.checked = selectableRows.length > 0 && checkedCount === selectableRows.length;
    selectAll.indeterminate = checkedCount > 0 && checkedCount < selectableRows.length;
}

function toggleRowSelection(sheetRow, checked) {
    const rowNum = Number(sheetRow);
    if (!rowNum) return;
    if (checked) selectedSheetRows.add(rowNum);
    else selectedSheetRows.delete(rowNum);
    syncSelectAllCheckbox();
    updateBulkDeleteButton();
}

function toggleSelectAllRows(checkbox) {
    const selectableRows = filteredData.map(row => Number(row._sheetRow)).filter(Boolean);
    selectableRows.forEach(rowNum => {
        if (checkbox.checked) selectedSheetRows.add(rowNum);
        else selectedSheetRows.delete(rowNum);
    });
    document.querySelectorAll(".row-select-checkbox").forEach(item => {
        item.checked = checkbox.checked;
    });
    checkbox.indeterminate = false;
    updateBulkDeleteButton();
}

async function switchModule(moduleName) {
    currentModule = CONFIG.modules[moduleName] && !CONFIG.modules[moduleName].hidden ? moduleName : MODULE_ORDER[0] || "";
    moduleLoadSeq += 1;
    const seq = moduleLoadSeq;
    try { sessionStorage.setItem(MODULE_STORAGE_KEY, currentModule); } catch (_) { }
    const searchInput = document.getElementById("searchInput");
    if(searchInput) searchInput.value = "";
    clearSelectedRows();
    updateModuleTitle();
    renderTabs();
    updateModuleActions();
    renderFilterPanel();
    allData = [];
    filteredData = [];
    currentPage = 1;
    renderHeaders();
    renderTable();
    requestAnimationFrame(() => {
        if (seq === moduleLoadSeq && currentModule) fetchData(seq);
    });
}

async function fetchData(seq = moduleLoadSeq) {
    if(!currentModule) return;
    const headers = getHeaders();
    showLoading(`Đang tải dữ liệu ${currentModule}...`);
    try {
        if (seq !== moduleLoadSeq) return;
        await ensureModuleSheet(currentModule);
        if (seq !== moduleLoadSeq) return;
        if (!headers.length) {
            allData = [];
        } else {
            const range = `${quoteSheetName(currentModule)}!A2:${colName(headers.length - 1)}`;
            const data = await sheetsFetch(`/values/${encodeURIComponent(range)}`);
            if (seq !== moduleLoadSeq) return;
            const rows = data.values || [];
            allData = rows.map((row, index) => {
                const normalized = headers.map((_, cellIndex) => String(row[cellIndex] ?? ""));
                normalized._sheetRow = index + 2;
                return normalized;
            }).reverse();
        }
        filteredData = [...allData];
        renderFilterPanel();
        applyCurrentFilters();
        currentPage = 1;
        clearSelectedRows();
        renderHeaders();
        renderTable();
    } catch (err) {
        console.error(err);
        alert("Không thể tải dữ liệu: " + err.message);
    } finally {
        hideLoading();
    }
}

let currentFilters = {
    fromDate: "",
    toDate: "",
    san: "",
    gian: "",
    khung_h: ""
};

function setQuickDate(type) {
    const gmt7 = new Date(Date.now() + 7 * 3600 * 1000);
    if (type === 'today') {
        currentFilters.fromDate = gmt7.toISOString().slice(0, 10);
        currentFilters.toDate = gmt7.toISOString().slice(0, 10);
    } else if (type === 'week') {
        const day = gmt7.getUTCDay();
        const diff = day === 0 ? -6 : 1 - day; // Monday is first day
        const monday = new Date(gmt7.getTime() + diff * 24 * 3600 * 1000);
        const sunday = new Date(monday.getTime() + 6 * 24 * 3600 * 1000);
        currentFilters.fromDate = monday.toISOString().slice(0, 10);
        currentFilters.toDate = sunday.toISOString().slice(0, 10);
    } else if (type === 'month') {
        const y = gmt7.getUTCFullYear();
        const m = gmt7.getUTCMonth();
        const first = new Date(Date.UTC(y, m, 1));
        const last = new Date(Date.UTC(y, m + 1, 0));
        currentFilters.fromDate = first.toISOString().slice(0, 10);
        currentFilters.toDate = last.toISOString().slice(0, 10);
    }
    renderFilterPanel();
    filterTable();
}

function adjustDate(field, delta) {
    if (!currentFilters[field]) {
        currentFilters[field] = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
    } else {
        const parts = currentFilters[field].split("-");
        const d = new Date(Date.UTC(parts[0], parts[1]-1, parts[2]));
        d.setUTCDate(d.getUTCDate() + delta);
        currentFilters[field] = d.toISOString().slice(0, 10);
    }
    renderFilterPanel();
    filterTable();
}

function setKhungH(val) {
    currentFilters.khung_h = currentFilters.khung_h === val ? "" : val;
    renderFilterPanel();
    filterTable();
}

async function renderFilterPanel() {
    const panel = document.getElementById("filterPanel");
    if(!panel) return;
    
    const headers = getHeaders();
    const khung_h_idx = headers.indexOf("khung_h");
    const uniqueKhungH = khung_h_idx >= 0 ? [...new Set(allData.map(r => String(r[khung_h_idx]).trim()).filter(Boolean))].sort() : [];

    panel.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; gap: 10px; align-items:center; margin-bottom: 15px; padding: 10px; background: #f8fafc; border-radius: 8px; font-size: 0.9em;">
            <div style="display:flex; align-items:center; gap: 5px;">
                <strong>Từ ngày:</strong>
                <button type="button" class="icon-btn" onclick="adjustDate('fromDate', -1)" style="padding:4px;" title="Giảm 1 ngày"><i data-lucide="minus" style="width:14px;"></i></button>
                <input type="date" value="${currentFilters.fromDate}" onchange="currentFilters.fromDate = this.value; filterTable();" style="padding:4px;">
                <button type="button" class="icon-btn" onclick="adjustDate('fromDate', 1)" style="padding:4px;" title="Tăng 1 ngày"><i data-lucide="plus" style="width:14px;"></i></button>
            </div>
            <div style="display:flex; align-items:center; gap: 5px;">
                <strong>Đến ngày:</strong>
                <button type="button" class="icon-btn" onclick="adjustDate('toDate', -1)" style="padding:4px;" title="Giảm 1 ngày"><i data-lucide="minus" style="width:14px;"></i></button>
                <input type="date" value="${currentFilters.toDate}" onchange="currentFilters.toDate = this.value; filterTable();" style="padding:4px;">
                <button type="button" class="icon-btn" onclick="adjustDate('toDate', 1)" style="padding:4px;" title="Tăng 1 ngày"><i data-lucide="plus" style="width:14px;"></i></button>
            </div>
            <div style="display:flex; gap: 5px;">
                <button type="button" class="secondary-btn" onclick="setQuickDate('today')" style="padding:4px 8px;">Hôm nay</button>
                <button type="button" class="secondary-btn" onclick="setQuickDate('week')" style="padding:4px 8px;">Tuần này</button>
                <button type="button" class="secondary-btn" onclick="setQuickDate('month')" style="padding:4px 8px;">Tháng này</button>
            </div>
            <div style="display:flex; align-items:center; gap: 5px;">
                <strong>Sàn:</strong>
                <input type="text" placeholder="Lọc sàn..." value="${currentFilters.san}" oninput="currentFilters.san = this.value; filterTable();" style="width:100px; padding:4px;">
            </div>
            <div style="display:flex; align-items:center; gap: 5px;">
                <strong>Gian:</strong>
                <input type="text" placeholder="Lọc gian..." value="${currentFilters.gian}" oninput="currentFilters.gian = this.value; filterTable();" style="width:100px; padding:4px;">
            </div>
            <div style="display:flex; align-items:center; gap: 5px; flex-wrap:wrap;">
                <strong>Khung giờ:</strong>
                ${uniqueKhungH.length === 0 ? '<span style="color:gray;">Chưa có</span>' : uniqueKhungH.map(kh => `
                    <button type="button" class="${currentFilters.khung_h === kh ? 'primary-btn' : 'secondary-btn'}" onclick="setKhungH('${escapeHtml(kh)}')">${escapeHtml(kh)}</button>
                `).join("")}
            </div>
        </div>
    `;
    if (window.lucide) window.lucide.createIcons();
}

function applyCurrentFilters() {
    const term = document.getElementById("searchInput")?.value.trim().toLowerCase() || "";
    const headers = getHeaders();
    const ngay_idx = headers.indexOf("ngay");
    const san_idx = headers.indexOf("san");
    const gian_idx = headers.indexOf("gian");
    const khung_idx = headers.indexOf("khung_h");

    filteredData = allData.filter(row => {
        const matchesSearch = !term || row.some(cell => String(cell).toLowerCase().includes(term));
        if (!matchesSearch) return false;

        if (ngay_idx >= 0 && (currentFilters.fromDate || currentFilters.toDate)) {
            const rowDateStr = String(row[ngay_idx]).trim();
            if (rowDateStr) {
                let rowDate = new Date(rowDateStr);
                if (rowDateStr.includes("/")) {
                    const parts = rowDateStr.split("/");
                    rowDate = new Date(parts[2], parts[1]-1, parts[0]);
                }
                if (currentFilters.fromDate) {
                    const fromD = new Date(currentFilters.fromDate);
                    if (rowDate < fromD) return false;
                }
                if (currentFilters.toDate) {
                    const toD = new Date(currentFilters.toDate);
                    toD.setHours(23, 59, 59);
                    if (rowDate > toD) return false;
                }
            }
        }

        if (currentFilters.san && san_idx >= 0) {
            if (!String(row[san_idx]).toLowerCase().includes(currentFilters.san.toLowerCase())) return false;
        }

        if (currentFilters.gian && gian_idx >= 0) {
            if (!String(row[gian_idx]).toLowerCase().includes(currentFilters.gian.toLowerCase())) return false;
        }

        if (currentFilters.khung_h && khung_idx >= 0) {
            if (String(row[khung_idx]).trim() !== currentFilters.khung_h) return false;
        }

        return true;
    });
}

function renderHeaders() {
    const head = document.getElementById("tableHead");
    if (!head || !canBulkSelectRows()) return;
    const headers = getHeaders().filter(header => header !== "id");
    head.innerHTML = `<tr>
        <th class="select-col">
            <input id="selectAllRows" type="checkbox" onchange="toggleSelectAllRows(this)" onclick="event.stopPropagation()" title="Chọn tất cả dòng đang lọc">
        </th>
        ${headers.map(header => `<th>${escapeHtml(header.toUpperCase())}</th>`).join("")}
    </tr>`;
    syncSelectAllCheckbox();
}

async function togglePrintStatus(sheetRow, newState, pdfValue) {
    if (newState === "Đã in" && pdfValue) {
        const links = String(pdfValue).split(/[\n, ]+/).filter(l => l.startsWith("http"));
        links.forEach(link => window.open(link, '_blank'));
    }
    
    const rowIndex = allData.findIndex(r => Number(r._sheetRow) === sheetRow);
    if (rowIndex >= 0) {
        const headerIdx = getHeaders().indexOf("xac_nhan");
        if (headerIdx >= 0) {
            allData[rowIndex][headerIdx] = newState;
            filterTable();
            try {
                await writeRecordRow(allData[rowIndex], sheetRow);
            } catch (err) {
                console.error(err);
                alert("Lỗi khi cập nhật trạng thái: " + err.message);
            }
        }
    }
}

function renderTable() {
    const wrapper = document.getElementById("tableWrapper");
    if(wrapper) wrapper.style.display = "block";

    const tbody = document.getElementById("tableBody");
    if(!tbody) return;
    const storageHeaders = getHeaders();
    const headers = storageHeaders.filter(header => header !== "id");
    const start = (currentPage - 1) * rowsPerPage;
    const pageData = filteredData.slice(start, start + rowsPerPage);
    tbody.innerHTML = pageData.map((row, rowIndex) => {
        const cells = headers.map((header, index) => {
            const sourceIndex = storageHeaders.indexOf(header);
            let value = row[sourceIndex] || "";
            const text = String(value).trim();
            
            if (header === "xac_nhan") {
                const isPrinted = text === "Đã in";
                const btnClass = isPrinted ? "secondary-btn" : "primary-btn";
                const pdfIndex = storageHeaders.indexOf("file_pdf");
                const pdfValue = pdfIndex >= 0 ? row[pdfIndex] || "" : "";
                const sheetRow = Number(row._sheetRow);
                return `<td onclick="event.stopPropagation()"><button type="button" class="${btnClass}" style="padding: 4px 8px; font-size: 0.85em;" onclick="togglePrintStatus(${sheetRow}, '${isPrinted ? 'Chưa in' : 'Đã in'}', '${escapeJsString(pdfValue)}')">${isPrinted ? 'Đã in' : 'Chưa in'}</button></td>`;
            }

            if (text.startsWith("http://") || text.startsWith("https://")) {
                const links = text.split(/[\n, ]+/).filter(l => l.startsWith("http"));
                const html = links.map((link, i) => `<a href="${escapeHtml(link)}" target="_blank" style="display:block; margin-bottom:4px; color:blue; text-decoration:underline;">Xem File ${links.length > 1 ? i+1 : ''}</a>`).join("");
                return `<td>${html}</td>`;
            }
            const displayValue = isNumericHeader(header) ? formatDisplayNumber(value) : value;
            return `<td>${escapeHtml(displayValue)}</td>`;
        }).join("");
        const sheetRow = Number(row._sheetRow);
        const selectCell = `<td class="select-col">
            <input class="row-select-checkbox" type="checkbox" data-sheet-row="${sheetRow}" ${selectedSheetRows.has(sheetRow) ? "checked" : ""} onclick="event.stopPropagation()" onchange="toggleRowSelection(${sheetRow}, this.checked)">
        </td>`;
        const action = `openRecordForm(${start + rowIndex})`;
        return `<tr ondblclick="${action}">${selectCell}${cells}</tr>`;
    }).join("");
    if (!pageData.length) {
        tbody.innerHTML = `<tr><td colspan="${headers.length + 1}">Chưa có dữ liệu.</td></tr>`;
    }
    syncSelectAllCheckbox();
    renderPagination();
}

function renderPagination() {
    const totalRows = filteredData.length;
    const totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
    const pagination = document.getElementById("pagination");
    if(!pagination) return;
    if (totalRows <= rowsPerPage) {
        pagination.innerHTML = "";
        return;
    }
    pagination.innerHTML = `
        <button class="pagination-btn" onclick="changePage(-1)" ${currentPage === 1 ? "disabled" : ""}>
            <i data-lucide="chevron-left" style="width:16px;"></i> Trước
        </button>
        <div class="page-info">Trang ${currentPage} / ${totalPages} (${totalRows} dòng)</div>
        <button class="pagination-btn" onclick="changePage(1)" ${currentPage === totalPages ? "disabled" : ""}>
            Tiếp <i data-lucide="chevron-right" style="width:16px;"></i>
        </button>
    `;
    lucide.createIcons();
}

function changePage(delta) {
    const totalRows = filteredData.length;
    const totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
    currentPage = Math.min(Math.max(currentPage + delta, 1), totalPages);
    renderTable();
    document.querySelector(".table-wrapper")?.scrollTo({ top: 0 });
}

function filterTable() {
    clearSelectedRows();
    applyCurrentFilters();
    currentPage = 1;
    renderTable();
}

async function writeRecordRow(row, sheetRow) {
    const headers = getHeaders();
    const endCol = colName(headers.length - 1);
    const range = `${quoteSheetName(currentModule)}!A${sheetRow}:${endCol}${sheetRow}`;
    await sheetsFetch(`/values/${encodeURIComponent(range)}?valueInputOption=RAW`, {
        method: "PUT",
        body: JSON.stringify({ values: [normalizeRow(row)] })
    });
}

async function appendRecordRows(rows) {
    const range = `${quoteSheetName(currentModule)}!A2`;
    await sheetsFetch(`/values/${encodeURIComponent(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
        method: "POST",
        body: JSON.stringify({ values: rows.map(normalizeRow) })
    });
}

async function deleteRecordRow(sheetRow) {
    const sheet = spreadsheetSheets.get(currentModule);
    if (!sheet) throw new Error(`Không tìm thấy sheet ${currentModule}.`);
    const rowNum = Number(sheetRow);
    if (!rowNum || rowNum < 2) throw new Error("Không xác định được dòng cần xóa.");
    await batchUpdate([{
        deleteDimension: {
            range: {
                sheetId: sheet.sheetId,
                dimension: "ROWS",
                startIndex: rowNum - 1,
                endIndex: rowNum
            }
        }
    }]);
}

async function deleteRecordRows(sheetRows) {
    const sheet = spreadsheetSheets.get(currentModule);
    if (!sheet) throw new Error(`Không tìm thấy sheet ${currentModule}.`);
    const rows = [...new Set(sheetRows.map(Number).filter(row => row >= 2))].sort((a, b) => b - a);
    if (!rows.length) return;
    await batchUpdate(rows.map(rowNum => ({
        deleteDimension: {
            range: {
                sheetId: sheet.sheetId,
                dimension: "ROWS",
                startIndex: rowNum - 1,
                endIndex: rowNum
            }
        }
    })));
}

async function deleteSelectedRows() {
    if (!canBulkSelectRows() || !selectedSheetRows.size) return;
    const rows = [...selectedSheetRows];
    if (!confirm(`Xóa ${rows.length} dòng đã chọn khỏi module ${getModuleConfig().label}?`)) return;
    showLoading("Đang xóa dữ liệu...");
    try {
        await deleteRecordRows(rows);
        clearSelectedRows();
        await fetchData();
    } catch (err) {
        console.error(err);
        alert("Không xóa được dữ liệu: " + err.message);
    } finally {
        hideLoading();
    }
}

function renderOptionButtons(fieldId, value, options) {
    return `
        <div class="option-buttons" data-option-field="${escapeHtml(fieldId)}">
            <input id="${escapeHtml(fieldId)}" type="hidden" value="${escapeHtml(value)}">
            ${options.map(option => `<button type="button" class="${String(value).toLowerCase() === option.toLowerCase() ? "active" : ""}" onclick="setOptionButtonValue(this, '${escapeJsString(option)}')">${escapeHtml(option)}</button>`).join("")}
        </div>
    `;
}

function setOptionButtonValue(button, value) {
    const group = button.closest(".option-buttons");
    if (!group) return;
    const input = group.querySelector("input");
    if (input) input.value = value;
    group.querySelectorAll("button").forEach(item => item.classList.toggle("active", item === button));
}

function renderFormFields(row = null) {
    const container = document.getElementById("formFields");
    if(!container) return;
    const textareaHeaders = getModuleConfig().textareaHeaders || [];
    const statusOptions = getModuleConfig().statusOptions || [];
    const statusHeader = getHeaders().find(h => h.includes("trang_thai") || h.includes("tinh_trang"));
    container.innerHTML = getHeaders().map((header, index) => {
        const rawValue = row?.[index] ?? (header === "id" ? generateNextId() : (header === "ngay" ? new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10) : ""));
        const value = escapeHtml(rawValue);
        if (header === "id") {
            return `<label><span>${escapeHtml(header.toUpperCase())}</span><input id="formField_${index}" type="text" value="${value}" readonly></label>`;
        }
        if (header === "xac_nhan") {
            const val = value || "Chưa in";
            return `<input id="formField_${index}" type="hidden" value="${escapeHtml(val)}">`;
        }
        if (header === "file_pdf" || header === "pdf_tong") {
            const links = String(value).split(/[\n, ]+/).filter(l => l.startsWith("http"));
            const existingLinksHtml = links.length ? `<div style="margin-bottom: 8px;">${links.map((link, i) => `<a href="${escapeHtml(link)}" target="_blank" style="color: blue; text-decoration: underline; margin-right: 8px;" onclick="event.stopPropagation()">Xem PDF ${links.length > 1 ? i+1 : ''}</a>`).join("")}</div>` : '';
            return `<label class="wide-field">
                <span>${escapeHtml(header.toUpperCase())}</span>
                ${existingLinksHtml}
                <input id="formField_${index}" type="file" accept=".pdf,application/pdf" multiple>
                <input id="formField_${index}_hidden" type="hidden" value="${escapeHtml(value)}">
                <div style="font-size: 0.8em; color: gray; margin-top: 4px;">File sẽ được tự động tải lên để lấy link. Có thể chọn nhiều file.</div>
            </label>`;
        }
        if (header === statusHeader && statusOptions.length) {
            const optionValue = rawValue || statusOptions[0];
            return `<label class="wide-field"><span>${escapeHtml(header.toUpperCase())}</span>${renderOptionButtons(`formField_${index}`, optionValue, statusOptions)}</label>`;
        }
        if (textareaHeaders.includes(header)) {
            return `<label class="wide-field"><span>${escapeHtml(header.toUpperCase())}</span><textarea id="formField_${index}" rows="4">${value}</textarea></label>`;
        }
        const type = header.includes("ngay") ? "date" : "text";
        let suggestionsHtml = "";
        
        if (header === "san" || header === "khung_h" || header === "gian") {
            let options = [];
            const dataOptions = [...new Set(allData.map(r => String(r[index]).trim()).filter(Boolean))].sort();
            
            if (header === "san") {
                options = ["shopee", "lazada", "tiktok", "đơn ngoài"];
                dataOptions.forEach(opt => {
                    if (!options.some(o => o.toLowerCase() === opt.toLowerCase())) {
                        options.push(opt);
                    }
                });
            } else {
                options = dataOptions;
            }
            
            if (options.length > 0) {
                suggestionsHtml = `<div class="suggestions-container" style="margin-top: 6px; display: flex; gap: 6px; flex-wrap: wrap;">
                    ${options.map(o => `<button type="button" class="secondary-btn" style="padding: 4px 8px; font-size: 0.85em; border-radius: 4px;" onclick="document.getElementById('formField_${index}').value = '${escapeJsString(o)}'">${escapeHtml(o)}</button>`).join("")}
                </div>`;
            }
        }

        return `<label style="margin-bottom: 15px; display: block;">
            <span>${escapeHtml(header.toUpperCase())}</span>
            <input id="formField_${index}" type="${type}" value="${value}">
            ${suggestionsHtml}
        </label>`;
    }).join("");
}

async function openRecordForm(rowIndex = null) {
    const row = rowIndex === null ? null : filteredData[rowIndex];
    const editingInput = document.getElementById("editingSheetRow");
    if(editingInput) editingInput.value = row?._sheetRow || "";
    
    const titleEl = document.getElementById("productModalTitle");
    if(titleEl) titleEl.innerText = row
        ? `Sửa ${getModuleConfig().label}`
        : `Thêm mới ${getModuleConfig().label}`;
        
    const deleteBtn = document.getElementById("deleteBtn");
    if(deleteBtn) deleteBtn.style.display = row ? "inline-flex" : "none";
    
    renderFormFields(row);
    
    const modal = document.getElementById("productModal");
    if(modal) modal.classList.add("active");
    document.getElementById("formField_1")?.focus();
}

function closeProductForm() {
    const modal = document.getElementById("productModal");
    if(modal) modal.classList.remove("active");
}

async function uploadToGoFile(file, index = 1, total = 1) {
    showLoading(`Đang tải file lên máy chủ (GoFile)... (${index}/${total})`);
    const serverRes = await fetch("https://api.gofile.io/servers", { method: "GET" });
    const serverData = await serverRes.json();
    if (serverData.status !== "ok") throw new Error("GoFile Server Error");
    const server = serverData.data.servers[0].name;

    const formData = new FormData();
    formData.append("file", file);
    const uploadRes = await fetch(`https://${server}.gofile.io/contents/uploadfile`, {
        method: "POST",
        body: formData
    });
    
    const uploadData = await uploadRes.json();
    if (uploadData.status !== "ok") throw new Error("GoFile Upload Error");
    return uploadData.data.downloadPage;
}

async function saveRecordFromForm(event) {
    event.preventDefault();
    showLoading("Đang xử lý dữ liệu...");
    try {
        let row = await Promise.all(getHeaders().map(async (header, index) => {
            if (header === "file_pdf" || header === "pdf_tong") {
                const fileInput = document.getElementById(`formField_${index}`);
                const hiddenInput = document.getElementById(`formField_${index}_hidden`);
                if (fileInput && fileInput.files && fileInput.files.length > 0) {
                    const files = Array.from(fileInput.files);
                    const links = [];
                    for (let i = 0; i < files.length; i++) {
                        links.push(await uploadToGoFile(files[i], i + 1, files.length));
                    }
                    return links.join("\n");
                } else if (hiddenInput) {
                    return hiddenInput.value;
                }
            }
            return document.getElementById(`formField_${index}`)?.value.trim() || "";
        }));

        const editingSheetRow = Number(document.getElementById("editingSheetRow")?.value);

        if (editingSheetRow) {
            await writeRecordRow(row, editingSheetRow);
        } else {
            await appendRecordRows([row]);
        }
        closeProductForm();
        await fetchData();
        filterTable();
    } catch (err) {
        console.error(err);
        alert("Không lưu được dữ liệu: " + err.message);
    } finally {
        hideLoading();
    }
}

async function deleteCurrentRecord() {
    const sheetRow = Number(document.getElementById("editingSheetRow")?.value);
    if (!sheetRow) return;
    if (!confirm(`Xóa dòng này khỏi module ${currentModule}?`)) return;
    showLoading("Đang xóa dữ liệu...");
    try {
        await deleteRecordRow(sheetRow);
        closeProductForm();
        await fetchData();
        filterTable();
    } catch (err) {
        console.error(err);
        alert("Không xóa được dữ liệu: " + err.message);
    } finally {
        hideLoading();
    }
}



function readExcelRows(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = event => {
            try {
                const workbook = XLSX.read(new Uint8Array(event.target.result), { type: "array" });
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });
                const firstRow = rows[0] || [];
                const currentHeaders = getHeaders().map(header => header.toLowerCase());
                const fileHeaders = firstRow.map(cell => String(cell || "").trim().toLowerCase());
                const hasHeader = currentHeaders.some(header => fileHeaders.includes(header));
                resolve(hasHeader ? rows.slice(1) : rows);
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = () => reject(new Error(`Không thể đọc file ${file.name}`));
        reader.readAsArrayBuffer(file);
    });
}

async function handleFileUpload(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    await processFiles(files);
    event.target.value = "";
}

async function processFiles(files) {
    const excelFiles = files.filter(file => /\.(xlsx|xls|csv)$/i.test(file.name));
    if (!excelFiles.length) {
        alert("Vui lòng tải lên file Excel hoặc CSV.");
        return;
    }
    if (!confirm(`Thêm dữ liệu từ ${excelFiles.length} file vào module ${currentModule}?`)) return;

    showLoading("Đang xử lý file và cập nhật Google Sheets...");
    try {
        const rowsFromFiles = await Promise.all(excelFiles.map(readExcelRows));
        const generatedIds = [];
        const rows = rowsFromFiles
            .flat()
            .map(row => getHeaders().map((_, index) => row[index] ?? ""))
            .filter(row => row.some(cell => String(cell || "").trim()))
            .map(row => {
                if (!String(row[0] || "").trim()) {
                    row[0] = generateNextId(generatedIds);
                    generatedIds.push(row[0]);
                }
                return row;
            });
        if (!rows.length) throw new Error("Không có dòng dữ liệu hợp lệ để tải lên.");
        await appendRecordRows(rows);
        await fetchData();
        filterTable();
        alert(`Đã thêm ${rows.length} dòng vào module ${currentModule}.`);
    } catch (err) {
        console.error(err);
        alert("Lỗi khi tải dữ liệu: " + err.message);
    } finally {
        hideLoading();
    }
}

function initModalDismiss() {
    const modalMask = document.getElementById("productModal");
    if(!modalMask) return;
    modalMask.addEventListener("mousedown", event => {
        if (event.target === modalMask) closeProductForm();
    });
    document.addEventListener("mousedown", event => {
        if (!modalMask.classList.contains("active")) return;
        if (event.target.closest(".modal")) return;
        closeProductForm();
    });
}

function showApp() {
    const shell = document.querySelector(".app-shell");
    if(shell) shell.style.display = "";
}

async function startApp() {
    document.title = CONFIG.appName;
    const titleEl = document.getElementById("pageTitle");
    if(titleEl) titleEl.innerText = CONFIG.appName;
    const brandText = document.getElementById("brandText");
    if(brandText) brandText.innerHTML = "KIỀU<br>ĐỨC";
    try {
        const saved = sessionStorage.getItem(MODULE_STORAGE_KEY);
        if (saved && CONFIG.modules[saved] && !CONFIG.modules[saved].hidden) currentModule = saved;
    } catch (_) { }
    updateModuleTitle();
    renderTabs();
    updateModuleActions();
    if(window.lucide) lucide.createIcons();
    await renderFilterPanel();
    await fetchData();
}

async function init() {
    initModalDismiss();
    showApp();
    await startApp();
}

init();
