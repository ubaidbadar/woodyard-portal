/** A list with `item` added, or taken out when it was already there. */
export const flip = <Item>(list: readonly Item[], item: Item): Item[] => (list.includes(item) ? list.filter((other) => other !== item) : [...list, item]);
