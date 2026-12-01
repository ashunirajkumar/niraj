/******************
- HRC REPORT GENERATOR
- {{01}} = DATE ONLY
- A:H FILLED = REPORT GENERATE
- I FILLED = OLD TEMPLATE
- I BLANK = NEW TEMPLATE
- REPORT LINK = R COLUMN
 ******************/

const HRC_SHEET_NAME = "HRC";

const HRC_OLD_TEMPLATE_ID =
  "1zHlfvtLcW_M2FATRiINjufiCQYEvMH6iqF6u2b_bM5Y";

const HRC_NEW_TEMPLATE_ID =
  "1to_yIFnKkof89xFFt6a24FcYEs4kn1te0_it8SCEn5g";

const HRC_REPORT_FOLDER_ID =
  "18vL30YR3k4DovsV3AYexwSS1IZYibAcd";


/******************
- MAIN FUNCTION (FORM SUBMIT + MANUAL EDIT)
 ******************/
function createHRCReportSeparate(e) {
  try {
    let sheet;
    let row;

    if (e && e.range) {
      sheet = e.range.getSheet();
      row = e.range.getRow();

      if (e.range.getColumn() >= 18) return;
    } else if (e && e.namedValues) {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      sheet = ss.getSheetByName(HRC_SHEET_NAME);
      row = sheet ? sheet.getLastRow() : 2;
    } else {
      sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
      row = sheet.getActiveRange() ? sheet.getActiveRange().getRow() : 2;
    }

    if (!sheet || sheet.getName() !== HRC_SHEET_NAME) return;
    if (row <= 1) return;

    const data = sheet.getRange(row, 1, 1, 17).getDisplayValues()[0];

    // A:H me koi bhi cell khali ho to report nahi banegi
    if (data.slice(0, 8).some(v => String(v).trim() === "")) {
      return;
    }

    // Agar Column R me pehle se link hai to dobara nahi banegi
    const linkCell = sheet.getRange(row, 18);
    if (String(linkCell.getValue() || "").trim() !== "") return;

    const selectedTemplate =
      String(data[8]).trim() !== ""
        ? HRC_OLD_TEMPLATE_ID
        : HRC_NEW_TEMPLATE_ID;

    const rawDateVal = sheet.getRange(row, 1).getValue();
    const formattedDate = formatHRCDate(rawDateVal, data[0]);

    const values = {
      "{{01}}": formattedDate,
      "{{02}}": data[1],
      "{{03}}": data[2],
      "{{04}}": data[3],
      "{{05}}": data[4],
      "{{06}}": data[5],
      "{{07}}": data[6],
      "{{08}}": data[7],
      "{{09}}": data[8],
      "{{10}}": data[9],
      "{{11}}": data[10],
      "{{12}}": data[11],
      "{{13}}": data[12],
      "{{14}}": data[13],
      "{{15}}": data[14],
      "{{16}}": data[15],
      "{{17}}": data[16]
    };

    generateHRCSeparateReportSafe(
      selectedTemplate,
      values,
      linkCell
    );

  } catch (error) {
    console.error("HRC Report Main Error: " + error.message);
    throw error;
  }
}


/******************
- REMAINING ROWS REPORT GENERATOR
- A:H FILLED + R BLANK = GENERATE REPORT
 ******************/
function generateRemainingHRCReports() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HRC_SHEET_NAME);

  if (!sheet) {
    throw new Error("Sheet nahi mili: " + HRC_SHEET_NAME);
  }

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;

  let generatedCount = 0;

  for (let row = 2; row <= lastRow; row++) {
    const data = sheet.getRange(row, 1, 1, 17).getDisplayValues()[0];
    const linkCell = sheet.getRange(row, 18);
    const existingLink = String(linkCell.getValue() || "").trim();

    if (existingLink !== "") continue;
    if (data.slice(0, 8).some(v => String(v).trim() === "")) continue;

    const selectedTemplate =
      String(data[8]).trim() !== ""
        ? HRC_OLD_TEMPLATE_ID
        : HRC_NEW_TEMPLATE_ID;

    const rawDateVal = sheet.getRange(row, 1).getValue();
    const formattedDate = formatHRCDate(rawDateVal, data[0]);

    const values = {
      "{{01}}": formattedDate,
      "{{02}}": data[1],
      "{{03}}": data[2],
      "{{04}}": data[3],
      "{{05}}": data[4],
      "{{06}}": data[5],
      "{{07}}": data[6],
      "{{08}}": data[7],
      "{{09}}": data[8],
      "{{10}}": data[9],
      "{{11}}": data[10],
      "{{12}}": data[11],
      "{{13}}": data[12],
      "{{14}}": data[13],
      "{{15}}": data[14],
      "{{16}}": data[15],
      "{{17}}": data[16]
    };

    generateHRCSeparateReportSafe(selectedTemplate, values, linkCell);
    generatedCount++;
  }

  Logger.log("Total nayi reports bani: " + generatedCount);
}


/******************
- SAFE REPORT CREATOR (WITH FOLDER FALLBACK)
 ******************/
function generateHRCSeparateReportSafe(templateId, values, linkCell) {
  const templateFile = DriveApp.getFileById(templateId);

  const serial = sanitizeFilePart(values["{{17}}"] || "NoSerial");
  const logbook = sanitizeFilePart(values["{{16}}"] || "NoLog");
  const dateStr = sanitizeFilePart((values["{{01}}"] || "").replace(/\//g, "-"));
  const fileName = "HRC_" + serial + "_" + logbook + "_" + dateStr;

  const newFile = templateFile.makeCopy(fileName);

  try {
    const folder = DriveApp.getFolderById(HRC_REPORT_FOLDER_ID);
    newFile.moveTo(folder);
  } catch (err) {
    Logger.log("Folder move skip (" + fileName + "): " + err.message);
  }

  const doc = DocumentApp.openById(newFile.getId());
  replaceHRCSeparatePlaceholders(doc.getBody(), values);

  const header = doc.getHeader();
  if (header) {
    replaceHRCSeparatePlaceholders(header, values);
  }

  const footer = doc.getFooter();
  if (footer) {
    replaceHRCSeparatePlaceholders(footer, values);
  }

  doc.saveAndClose();
  linkCell.setValue(newFile.getUrl());
}


/******************
- SAFE DATE FORMATTER
 ******************/
function formatHRCDate(rawValue, displayFallback) {
  if (rawValue instanceof Date && !isNaN(rawValue.getTime())) {
    return Utilities.formatDate(
      rawValue,
      Session.getScriptTimeZone(),
      "dd/MM/yyyy"
    );
  }

  const str = String(displayFallback || rawValue || "").trim();
  if (!str) {
    throw new Error("Invalid or empty date in column A");
  }

  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(
      parsed,
      Session.getScriptTimeZone(),
      "dd/MM/yyyy"
    );
  }

  return str;
}


/******************
- PLACEHOLDER REPLACEMENT & HELPERS
 ******************/
function replaceHRCSeparatePlaceholders(element, values) {
  for (const key in values) {
    const pattern = escapeHRCSeparateRegex(key);
    element.replaceText(pattern, String(values[key] ?? ""));
  }
}

function escapeHRCSeparateRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sanitizeFilePart(text) {
  return String(text).replace(/[\\/:*?"<>|]/g, "_").trim();
}


/******************
- MANUAL TEST FUNCTION
 ******************/
function testLatestRow() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(HRC_SHEET_NAME);
  if (!sheet) {
    throw new Error("Sheet nahi mili: " + HRC_SHEET_NAME);
  }

  const lastRow = sheet.getLastRow();
  Logger.log("Sheet: " + sheet.getName() + " | Last Row: " + lastRow);

  if (lastRow <= 1) {
    throw new Error("Row 2 ya uske baad koi data nahi hai.");
  }

  createHRCReportSeparate({
    range: sheet.getRange(lastRow, 2)
  });
  Logger.log("Test poora hua! Column R check karein.");
}