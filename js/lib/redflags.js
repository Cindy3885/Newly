// Plain keyword safety net for the Virtual Doula. It never diagnoses. If a message sounds urgent,
// Newly shows emergency guidance immediately and does NOT hand the question to the AI.
const RULES = [
  { id: "selfharm", re: /(kill myself|end my life|ending it all|suicid|hurt myself|harm myself|harm(ing)? (my|the) baby|hurt (my|the) baby|don'?t want to (live|be here)|want to die)/i,
    msg: "I am really sorry you are feeling this way, and I am glad you said it. Please tell someone now. Call 112 from a cell phone, or go to your nearest emergency unit, or ask someone close to you to stay with you and take you to a clinic or doctor today. You do not have to cope with this alone." },
  { id: "bleeding", re: /\b(bleed(ing)?|haemorrhag\w*|hemorrhag\w*)\b|soaking (a |through )?(pad|pads)|passing clots|big clots/i,
    msg: "Bleeding in pregnancy or heavy bleeding after birth needs urgent assessment. Please call your clinic or doctor now or go to an emergency unit. Call 10177 or 112 if it is heavy, or you feel faint or dizzy." },
  { id: "movement", re: /(not moving|stopped moving|hasn'?t moved|no movement|less movement|fewer movements|moving less|reduced (fetal |baby )?movement|can'?t feel (the |my )?baby|baby (is |has )?(been )?quiet)/i,
    msg: "A change in your baby's movements needs checking the same day. Please contact your clinic or hospital now. Do not wait until tomorrow. If you cannot reach them, go to an emergency unit." },
  { id: "waters", re: /(waters? (have |has )?(broke|broken|breaking|gone)|my water broke|leaking (fluid|water|liquid))/i,
    msg: "If your waters may have broken, please call your clinic or hospital now and follow their instructions. Go in straight away if the fluid is green, brown or bloody, if you see the cord, or if your baby is moving less." },
  { id: "breathing", re: /(chest pain|can'?t breathe|cannot breathe|struggling to breathe|short(ness)? of breath|not breathing|stopped breathing|turning blue|gone blue|going blue|limp|floppy|unresponsive|won'?t wake up)/i,
    msg: "This could be an emergency. Please call 10177 or 112 from a cell phone now, or get to an emergency unit immediately." },
  { id: "seizure", re: /\b(seizure|convulsion|convulsing|had a fit|having a fit|fitting)\b/i,
    msg: "A fit is an emergency. Please call 10177 or 112 now." },
  { id: "preeclampsia", re: /(severe headache|worst headache|blurred vision|flashing lights|seeing spots|sudden swelling)/i,
    msg: "A severe headache, vision changes or sudden swelling can be signs of a serious pregnancy condition. Please call your clinic or doctor now or go to an emergency unit today. Do not wait." },
  { id: "babyfever", re: /(newborn|baby)[^.?!]{0,40}(fever|high temperature|38|39|40 ?degrees)/i,
    msg: "A fever in a newborn is urgent. Please contact your clinic or doctor right now or go to an emergency unit." },
];
export function detectUrgent(text) {
  const hits = RULES.filter((r) => r.re.test(text || ""));
  return { urgent: hits.length > 0, ids: hits.map((h) => h.id), messages: hits.map((h) => h.msg) };
}
