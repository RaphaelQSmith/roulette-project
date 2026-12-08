export const rouletteStateVersion = 1

const recognizedHeaders = new Set([
  'choice',
  'choices',
  'option',
  'options',
  'opcao',
  'opcoes',
  'name',
  'item',
  'items',
])

function normalizeChoices(values, fieldName) {
  if (!Array.isArray(values) || values.some((value) => typeof value !== 'string')) {
    throw new Error(`${fieldName} must be a list of text values.`)
  }
  return values.map((value) => value.trim()).filter(Boolean)
}

function parseJson(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('The JSON file is not valid.')
  }

  if (Array.isArray(data)) {
    return { choices: normalizeChoices(data, 'Choices'), pickedChoices: [] }
  }

  if (!data || data.formatVersion !== rouletteStateVersion) {
    throw new Error('Use a JSON array of choices or a roulette state export.')
  }

  return {
    choices: normalizeChoices(data.choices, 'Choices'),
    pickedChoices: normalizeChoices(data.pickedChoices ?? [], 'Picked choices'),
  }
}

function detectCsvDelimiter(text) {
  let commaCount = 0
  let semicolonCount = 0
  let insideQuotes = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    if (character === '"') {
      if (insideQuotes && text[index + 1] === '"') {
        index += 1
      } else {
        insideQuotes = !insideQuotes
      }
    } else if (!insideQuotes && (character === '\n' || character === '\r')) {
      break
    } else if (!insideQuotes && character === ',') {
      commaCount += 1
    } else if (!insideQuotes && character === ';') {
      semicolonCount += 1
    }
  }

  return semicolonCount > commaCount ? ';' : ','
}

function parseDelimitedText(text, delimiter) {
  const rows = []
  let row = []
  let value = ''
  let insideQuotes = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]

    if (character === '"') {
      if (insideQuotes && text[index + 1] === '"') {
        value += '"'
        index += 1
      } else {
        insideQuotes = !insideQuotes
      }
    } else if (character === delimiter && !insideQuotes) {
      row.push(value)
      value = ''
    } else if ((character === '\n' || character === '\r') && !insideQuotes) {
      if (character === '\r' && text[index + 1] === '\n') index += 1
      row.push(value)
      rows.push(row)
      row = []
      value = ''
    } else {
      value += character
    }
  }

  if (insideQuotes) throw new Error('The CSV file has an unclosed quoted value.')
  if (value.length || row.length) {
    row.push(value)
    rows.push(row)
  }

  return rows
}

function isHeader(value) {
  return recognizedHeaders.has(value.trim().replace(/^\uFEFF/, '').toLocaleLowerCase())
}

function choicesFromRows(rows) {
  const firstColumn = rows.map((row) => row[0] == null ? '' : String(row[0]).trim())
  if (firstColumn.length && isHeader(firstColumn[0])) firstColumn.shift()
  return firstColumn.filter(Boolean)
}

function parseCsv(text) {
  const delimiter = detectCsvDelimiter(text)
  const choices = choicesFromRows(parseDelimitedText(text, delimiter))
  if (!choices.length) throw new Error('The file does not contain any choices.')
  return { choices, pickedChoices: [] }
}

async function parseExcel(file) {
  let XLSX
  let workbook
  try {
    XLSX = await import('@e965/xlsx')
    workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
  } catch {
    throw new Error('The Excel file could not be read.')
  }

  const firstSheetName = workbook.SheetNames[0]
  if (!firstSheetName) throw new Error('The Excel workbook has no sheets.')

  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], {
    header: 1,
    raw: false,
    defval: '',
  })
  const choices = choicesFromRows(rows)
  if (!choices.length) throw new Error('The file does not contain any choices.')
  return { choices, pickedChoices: [] }
}

export async function parseRouletteFile(file) {
  const extension = file.name.split('.').pop()?.toLocaleLowerCase()

  if (extension === 'json') return parseJson(await file.text())
  if (extension === 'csv') return parseCsv(await file.text())
  if (extension === 'xls' || extension === 'xlsx') return parseExcel(file)

  throw new Error('Choose a JSON, CSV, XLS, or XLSX file.')
}

export function createRouletteState(choices, pickedChoices) {
  return {
    formatVersion: rouletteStateVersion,
    choices,
    pickedChoices,
  }
}
