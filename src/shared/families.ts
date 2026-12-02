export type FamilyFacet = "brand"|"origin"|"preparation"|"taste_notes"|"best_for";
export const familyFacetLabels:Record<FamilyFacet,string>={brand:"Brand",origin:"Origin",preparation:"Preparation",taste_notes:"Taste / character",best_for:"Best for"};
export type ProductFamily = {slug:string;name:string;introduction:string;image_url:string;image_alt:string;category:string;featured:boolean;sort_order:number;status:"draft"|"published";facets:FamilyFacet[];version:number;variety_count:number;available_variety_count:number;brand_count:number;pack_size_count:number;sku_count:number;facet_options:Partial<Record<FamilyFacet,string[]>>};

export const familyFacetPlaceholders:Record<FamilyFacet,string>={brand:"All brands",origin:"All origins",preparation:"All preparations",taste_notes:"All profiles",best_for:"All uses"};
