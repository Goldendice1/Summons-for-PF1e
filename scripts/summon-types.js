/**
 * Summon spell families ("modes") used to filter compendiums in the summon dialog.
 */
import { MODULE_ID } from './config.js';

export const SUMMON_TYPES = {
    monster: "Summon Monster",
    naturesAlly: "Summon Nature's Ally",
    misc: "Misc"
};

export const DEFAULT_SUMMON_TYPE = "monster";

/**
 * Determine which summon family a compendium pack belongs to.
 * An explicit `flags["summons-for-pf1e"].summonType` on the pack metadata wins;
 * otherwise the pack's name/label is used, so third-party packs following the
 * usual naming ("Summon Monster III", "summon-natures-ally-iii", ...) work too.
 * Pure function — no Foundry API dependencies.
 * @param {{metadata?: object, title?: string}} pack
 * @returns {"monster"|"naturesAlly"|"misc"}
 */
export function getPackSummonType(pack) {
    const flag = pack?.metadata?.flags?.[MODULE_ID]?.summonType;
    if (Object.hasOwn(SUMMON_TYPES, flag ?? "")) return flag;

    const text = `${pack?.metadata?.name ?? ""} ${pack?.title ?? pack?.metadata?.label ?? ""}`.toLowerCase();
    if (/nature[’']?s?[\s_-]*ally|minor[\s_-]*ally/.test(text)) return "naturesAlly";
    if (/summon[\s_-]*(minor[\s_-]*)?monster/.test(text)) return "monster";
    return "misc";
}

/**
 * Group packs by summon family, preserving the original pack order within each group.
 * @param {Array} packs
 * @returns {{monster: Array, naturesAlly: Array, misc: Array}}
 */
export function groupPacksBySummonType(packs) {
    const groups = Object.fromEntries(Object.keys(SUMMON_TYPES).map(type => [type, []]));
    for (const pack of packs) groups[getPackSummonType(pack)].push(pack);
    return groups;
}

/**
 * Pick the summon family the dialog should open on: the requested one if it has packs,
 * else the remembered one if it has packs, else the first family that has any packs.
 * @param {object} groups - Output of groupPacksBySummonType
 * @param {...string} preferred - Candidate types in priority order (undefined entries are skipped)
 * @returns {string}
 */
export function resolveSummonType(groups, ...preferred) {
    const available = Object.keys(SUMMON_TYPES).filter(type => groups[type]?.length);
    for (const type of preferred) {
        if (available.includes(type)) return type;
    }
    return available[0] ?? DEFAULT_SUMMON_TYPE;
}
