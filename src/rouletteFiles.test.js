import { describe, expect, it } from 'vitest'
import * as XLSX from '@e965/xlsx'
import { createRouletteState, parseRouletteFile } from './rouletteFiles'

function textFile(name, text) {
  return { name, text: async () => text }
}

describe('roulette file import/export', () => {
  it('imports a JSON array of choices', async () => {
    await expect(parseRouletteFile(textFile('choices.json', '[" Pizza ", "Tacos", ""]')))
      .resolves.toEqual({ choices: ['Pizza', 'Tacos'], pickedChoices: [] })
  })

  it('round-trips an exported JSON state including its picked order', async () => {
    const state = createRouletteState(['Sushi'], ['Pizza', 'Tacos'])
    await expect(parseRouletteFile(textFile('state.json', JSON.stringify(state))))
      .resolves.toEqual({ choices: state.choices, pickedChoices: state.pickedChoices })
  })

  it('imports CSV first-column values, handling headers, quoted commas, and semicolon delimiters', async () => {
    await expect(parseRouletteFile(textFile(
      'choices.csv',
      'Option;Notes\r\n"Pizza, extra cheese";Dinner\r\nTacos;Lunch\r\n',
    ))).resolves.toEqual({
      choices: ['Pizza, extra cheese', 'Tacos'],
      pickedChoices: [],
    })
  })

  it('imports the first column of the first Excel worksheet', async () => {
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet([['Choice', 'Notes'], ['Pizza', 'Dinner'], ['Tacos', 'Lunch']]),
      'Choices',
    )
    const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xls' })
    const file = {
      name: 'choices.xls',
      arrayBuffer: async () => buffer,
    }

    await expect(parseRouletteFile(file)).resolves.toEqual({
      choices: ['Pizza', 'Tacos'],
      pickedChoices: [],
    })
  })

  it('rejects invalid JSON and files without choices', async () => {
    await expect(parseRouletteFile(textFile('bad.json', '{')))
      .rejects.toThrow('The JSON file is not valid.')
    await expect(parseRouletteFile(textFile('empty.csv', 'Choice\n')))
      .rejects.toThrow('The file does not contain any choices.')
  })
})
