import { html } from "./ui.js";
// Short, reusable safety notices shown beside sensitive content (one text per kind).
const T = {
  doula: "The Virtual Doula gives general information only. It is not a doctor, midwife, nurse or qualified doula, and it can be wrong. For anything urgent, contact your healthcare provider or go to an emergency unit.",
  symptoms: "This is general information, not a diagnosis. Never assume a symptom is harmless. If you are worried, call your clinic or doctor. For an emergency call 10177 or 112 from a cell phone.",
  medication: "Do not start, stop or change any medicine or supplement because of something you read here. Always ask your doctor, midwife or pharmacist first.",
  labour: "Never use contraction timings alone to decide whether you are safe or when to go in. Follow the instructions your own healthcare provider gave you, and go in or call if you are worried at any point.",
  newborn: "If your baby seems unwell, is feeding poorly, is hard to wake, is breathing differently or you are worried, contact your clinic or doctor now or go to an emergency unit. Trust your instincts.",
  development: "Babies develop at different rates. This is general information and not a check-up. Talk to your clinic or doctor about any concern. Newly does not assess your baby's growth or development.",
  postpartum: "If you feel very low, anxious, unable to cope, or have thoughts of harming yourself or your baby, please tell someone today and contact your clinic or doctor. In an emergency call 10177 or 112.",
  nutrition: "General information only. Needs differ from person to person, so ask your healthcare provider about your own diet, supplements and any food allergies or conditions.",
  budget: "These are planning tools and estimates, not financial, tax, legal or insurance advice. Real costs vary.",
};
export const safetyNote = (kind) => html`<p class="notice safety" role="note"><strong>Please note.</strong> ${T[kind]}</p>`;
