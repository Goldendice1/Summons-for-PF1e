import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { getPackSummonType, groupPacksBySummonType, resolveSummonType } from '../scripts/summon-types.js';

function makePack(name, title, flags) {
    return { title, metadata: { name, label: title, flags } };
}

describe('getPackSummonType', () => {
    it('uses the summonType flag when present', () => {
        expect(getPackSummonType(makePack('my-pack', 'My Pack', { 'summons-for-pf1e': { summonType: 'naturesAlly' } })))
            .toBe('naturesAlly');
    });

    it('ignores an unknown flag value and falls back to the name', () => {
        expect(getPackSummonType(makePack('summon-monster-iii', 'Summon Monster III', { 'summons-for-pf1e': { summonType: 'bogus' } })))
            .toBe('monster');
    });

    it.each([
        ['summon-monster-i', 'Summon Monster I', 'monster'],
        ['summon-minor-monster', 'Summon Minor Monster', 'monster'],
        ['sm9', 'Summon Monster IX', 'monster'],
        ['summon-natures-ally-iv', "Summon Nature's Ally IV", 'naturesAlly'],
        ['sna2', 'Summon Nature’s Ally II', 'naturesAlly'],
        ['summon-minor-ally', 'Summon Minor Ally', 'naturesAlly'],
        ['summon-misc', 'Miscellaneous', 'misc'],
        ['bestiary', 'Bestiary 1', 'misc'],
    ])('%s / %s → %s', (name, title, expected) => {
        expect(getPackSummonType(makePack(name, title))).toBe(expected);
    });

    it('treats a pack with no metadata as misc', () => {
        expect(getPackSummonType({})).toBe('misc');
    });
});

describe('groupPacksBySummonType', () => {
    it('groups packs and preserves order within each group', () => {
        const sm1 = makePack('summon-monster-i', 'Summon Monster I');
        const sm2 = makePack('summon-monster-ii', 'Summon Monster II');
        const sna1 = makePack('summon-natures-ally-i', "Summon Nature's Ally I");
        const misc = makePack('summon-misc', 'Miscellaneous');
        const groups = groupPacksBySummonType([sm1, sna1, misc, sm2]);
        expect(groups.monster).toEqual([sm1, sm2]);
        expect(groups.naturesAlly).toEqual([sna1]);
        expect(groups.misc).toEqual([misc]);
    });

    it('returns empty groups for no packs', () => {
        expect(groupPacksBySummonType([])).toEqual({ monster: [], naturesAlly: [], misc: [] });
    });
});

describe('resolveSummonType', () => {
    const groups = { monster: [{}], naturesAlly: [{}], misc: [] };

    it('prefers the first candidate that has packs', () => {
        expect(resolveSummonType(groups, 'naturesAlly', 'monster')).toBe('naturesAlly');
    });

    it('skips undefined and empty candidates', () => {
        expect(resolveSummonType(groups, undefined, 'misc', 'naturesAlly')).toBe('naturesAlly');
    });

    it('falls back to the first mode with packs', () => {
        expect(resolveSummonType({ monster: [], naturesAlly: [], misc: [{}] }, 'monster')).toBe('misc');
    });

    it('falls back to monster when nothing has packs', () => {
        expect(resolveSummonType({ monster: [], naturesAlly: [], misc: [] })).toBe('monster');
    });
});

describe('module.json packs', () => {
    const manifest = JSON.parse(readFileSync(new URL('../module.json', import.meta.url), 'utf8'));

    it('every Actor pack is classified by its flag the same way as by its name', () => {
        for (const p of manifest.packs.filter(p => p.type === 'Actor')) {
            const byFlag = getPackSummonType({ title: p.label, metadata: { name: p.name, label: p.label, flags: p.flags } });
            const byName = getPackSummonType({ title: p.label, metadata: { name: p.name, label: p.label } });
            expect(byFlag, p.name).toBe(byName);
        }
    });

    it('every pack appears in a pack folder', () => {
        const collect = (folders) => folders.flatMap(f => [...f.packs, ...collect(f.folders ?? [])]);
        const foldered = collect(manifest.packFolders);
        for (const p of manifest.packs) expect(foldered, p.name).toContain(p.name);
    });
});
