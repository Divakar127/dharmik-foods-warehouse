export const enquiryTopics = [
  { value:"general", label:"General question" }, { value:"product", label:"Products & ingredients" },
  { value:"order", label:"My order" }, { value:"delivery", label:"Delivery" },
  { value:"wholesale", label:"Wholesale & partnerships" }, { value:"feedback", label:"Feedback" },
] as const;
export const enquiryStatuses = [
  { value:"new", label:"New" }, { value:"in_progress", label:"In progress" },
  { value:"resolved", label:"Resolved" }, { value:"spam", label:"Spam" },
] as const;
export type EnquiryTopic = typeof enquiryTopics[number]["value"];
export type EnquiryStatus = typeof enquiryStatuses[number]["value"];
export type EnquirySummary = { id:string; reference:string; name:string; email:string; phone:string; topic:EnquiryTopic; subject:string; status:EnquiryStatus; version:number; created_at:string; updated_at:string; order_reference:string; message_preview:string };
export type EnquiryDetail = Omit<EnquirySummary,"message_preview"> & { message:string; notes:string };
export type EnquiryPage = { items:EnquirySummary[]; total:number; page:number; page_size:number; counts:Record<EnquiryStatus,number> };
