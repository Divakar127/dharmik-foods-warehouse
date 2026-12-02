import taxonomy from "./catalog-taxonomy.json";
export const categoryGroups = taxonomy.departments;
export const categories = categoryGroups.flatMap(group=>group.categories.map(category=>category.name));
export const normalizeCategory = (value:string) => (taxonomy.legacy_aliases as Record<string,string>)[value] || value;
export const departmentFor = (category:string) => categoryGroups.find(group=>group.categories.some(item=>item.name===normalizeCategory(category)))?.name || "";
export const isFoodCategory = (category:string) => departmentFor(category)==="Food";
