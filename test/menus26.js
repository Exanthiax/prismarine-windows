/* eslint-env mocha */
const assert = require('node:assert/strict')

describe('26.4 menu registry', () => {
  it('opens the jukebox on 26.4.1', () => {
    assert.equal(require('../')('26.4.1').createWindow(5, 8, 'Jukebox').type, 'minecraft:jukebox')
  })

  it('opens jukebox and shifted smithing by the native menu id', () => {
    const { createWindow } = require('../')('26.4')
    const jukebox = createWindow(5, 8, 'Jukebox')
    assert.equal(jukebox.type, 'minecraft:jukebox')
    assert.equal(jukebox.inventoryStart, 27)
    assert.equal(jukebox.slots.length, 63)
    const smithing = createWindow(5, 22, 'Smithing')
    assert.equal(smithing.type, 'minecraft:smithing')
    assert.equal(smithing.inventoryStart, 4)
    assert.equal(smithing.craftingResultSlot, 3)
    assert.equal(createWindow(1, 25, 'Stonecutter').type, 'minecraft:stonecutter')
  })

  it('keeps the old anvil id on 26.1', () => {
    assert.equal(require('../')('26.1').createWindow(6, 8, 'Anvil').type, 'minecraft:anvil')
  })

  it('keeps component patches when splitting and placing a stack', () => {
    const Item = require('prismarine-item')('26.4')
    const win = require('../')('26.4').createWindow(1, 0, 'Chest')
    const source = Item.fromNotch({
      itemId: 1,
      itemCount: 4,
      components: [{ type: 'dispense_behavior', data: { type: 'string', value: 'pack:custom' } }],
      removeComponents: [{ type: 'lore' }]
    })
    win.updateSlot(0, source)
    const click = slot => win.acceptClick({ slot, item: win.slots[slot], mouseButton: 1, mode: 0 })
    click(0)
    click(1)
    assert.equal(win.slots[0].count, 2)
    assert.equal(win.slots[1].count, 1)
    assert.equal(win.selectedItem.count, 1)
    assert.ok(Item.equal(win.slots[0], win.slots[1], false))
    win.slots[1].components[0].data.value = 'pack:other'
    assert.equal(win.slots[0].components[0].data.value, 'pack:custom')
    click(1)
    assert.equal(win.selectedItem.components[0].data.value, 'pack:other')
  })

  it('merges a split stack that carries a decoded long tag', () => {
    class Decoded extends Array {}
    const win = require('../')('26.4').createWindow(1, 0, 'Chest')
    const { fromNotch } = require('prismarine-item')('26.4')
    win.updateSlot(0, fromNotch({
      itemId: 1,
      itemCount: 10,
      components: [{ type: 'custom_data', data: { type: 'compound', value: { time: { type: 'long', value: Decoded.from([1, 2]) } } } }],
      removeComponents: []
    }))
    const click = (slot, mouseButton) => win.acceptClick({ slot, item: win.slots[slot], mouseButton, mode: 0 })
    click(0, 1)
    click(0, 0)
    assert.equal(win.slots[0].count, 10)
    assert.equal(win.selectedItem, null)
  })

  it('finds a stack by a long tag that was rebuilt from JSON', () => {
    class Decoded extends Array {}
    for (const version of ['1.12.2', '1.20.4']) {
      const Item = require('prismarine-item')(version)
      const win = require('../')(version).createWindow(1, version === '1.12.2' ? 'minecraft:chest' : 0, 'Chest', 27)
      const tag = value => ({ type: 'compound', name: '', value: { time: { type: 'long', value } } })
      win.updateSlot(0, new Item(1, 1, 0, tag(Decoded.from([1, 2]))))
      assert.equal(win.findItemRange(0, 5, 1, null, false, tag([1, 2])), win.slots[0])
      assert.equal(win.findItemRange(0, 5, 1, null, false, tag([1, 3])), null)
    }
  })
})
