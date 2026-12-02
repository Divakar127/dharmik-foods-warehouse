export type FamilyFacet = "brand"|"origin"|"preparation"|"taste_notes"|"best_for";
export const familyFacetLabels:Record<FamilyFacet,string>={brand:"Brand",origin:"Origin",preparation:"Preparation",taste_notes:"Taste / character",best_for:"Best for"};
export type FamilyLens="auto"|"spectrum"|"map"|"table"|"plot"|"tiles"|"tabs"|"use"|"none";
export type FamilyAxis="variety_group"|"preparation"|"brand"|"origin"|"taste_notes";
export type ScaleSetting={label:string;low:string;high:string};
export type FamilyDisplay={title:string;subtitle:string;spectrum_scale:"primary"|"secondary";map_rows:FamilyAxis;map_columns:FamilyAxis;show_uses:boolean;uses_title:string;primary:ScaleSetting;secondary:ScaleSetting};
export const defaultDisplay:FamilyDisplay={title:"",subtitle:"",spectrum_scale:"primary",map_rows:"variety_group",map_columns:"preparation",show_uses:true,uses_title:"What are you cooking?",primary:{label:"Flavour",low:"Mild",high:"Robust"},secondary:{label:"Cooking effort",low:"Quick",high:"Plan ahead"}};
export const displayFor=(family?:{display?:Partial<FamilyDisplay>}|null):FamilyDisplay=>({...defaultDisplay,...(family?.display||{}),primary:{...defaultDisplay.primary,...(family?.display?.primary||{})},secondary:{...defaultDisplay.secondary,...(family?.display?.secondary||{})}});
/** Product fields a comparison grid can use as rows or columns. */
export const axisOptions:{value:FamilyAxis;label:string;description:string}[]=[
 {value:"variety_group",label:"Type (variety group)",description:"e.g. Whole grains, Ready to cook"},
 {value:"preparation",label:"Form / preparation",description:"e.g. Whole, Split, Raw, Filtered"},
 {value:"brand",label:"Brand",description:"Each brand the family carries"},
 {value:"origin",label:"Origin",description:"Region or farm the variety comes from"},
 {value:"taste_notes",label:"Character",description:"The variety's taste / character text"},
];
/** Display modes. Any family can use any mode; the storefront falls back when the data can't support it. */
export const lensModes:{value:FamilyLens;label:string;summary:string;bestFor:string}[]=[
 {value:"spectrum",label:"Colour scale",summary:"Varieties in a row along one scale, coloured by their swatch.",bestFor:"Honey, oils, teas: anything that runs light → dark or mild → bold"},
 {value:"map",label:"Comparison grid",summary:"A table placing each variety by two fields, such as Type × Form.",bestFor:"Pulses, rice, flours: two independent choices"},
 {value:"table",label:"Comparison table",summary:"Every variety as one row with its scales, uses and starting price.",bestFor:"Large ranges shoppers want to scan at once"},
 {value:"plot",label:"Two-scale map",summary:"Each variety plotted by both scales, e.g. Flavour × Cooking effort.",bestFor:"When two qualities trade off against each other"},
 {value:"tiles",label:"Colour tiles",summary:"Large paint-chip tiles, one per variety.",bestFor:"Visually distinct ranges: honey, spices, dals"},
 {value:"tabs",label:"Group tabs",summary:"One tab per variety type, so the page stays short.",bestFor:"Families with clear types such as Whole / Ready to cook"},
 {value:"use",label:"Use-case chips",summary:"Leads with “What is it for?” chips from each variety’s Best for.",bestFor:"When shoppers know the dish, not the variety name"},
 {value:"none",label:"Cards only",summary:"No overview panel, just the variety cards.",bestFor:"Small families of two or three varieties"},
 {value:"auto",label:"Automatic",summary:"Picks the richest view this family’s data supports.",bestFor:"When you’re not sure yet"},
];
export type ProductFamily = {slug:string;name:string;introduction:string;image_url:string;image_alt:string;category:string;featured:boolean;sort_order:number;status:"draft"|"published";local_name?:string;lens?:FamilyLens;display?:FamilyDisplay;swatches?:string[];groups?:string[];facets:FamilyFacet[];version:number;variety_count:number;available_variety_count:number;brand_count:number;pack_size_count:number;sku_count:number;facet_options:Partial<Record<FamilyFacet,string[]>>};

export const familyFacetPlaceholders:Record<FamilyFacet,string>={brand:"All brands",origin:"All origins",preparation:"All preparations",taste_notes:"All profiles",best_for:"All uses"};
