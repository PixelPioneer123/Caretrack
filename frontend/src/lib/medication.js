// Shared by the Medications page and the health-profile questionnaire.
export const FREQUENCIES = {
  "Once daily": ["08:00"],
  "Twice daily": ["08:00", "20:00"],
  "Three times daily": ["08:00", "14:00", "20:00"],
  "Four times daily": ["07:00", "12:00", "17:00", "21:00"],
  "As needed": [],
};
export const ROUTES = ["Oral", "Injection", "Inhaled", "Topical", "Other"];
export const todayStr = () => new Date().toLocaleDateString("en-CA");

// { Antidiabetic: [...], Insulin: [...], ... } for <optgroup>
export function groupCatalog(catalog) {
  const groups = {};
  catalog.forEach((m) => { (groups[m.medicine_type || "Other"] ||= []).push(m); });
  return groups;
}
