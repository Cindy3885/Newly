// Educational copy for Milestone 1. Deliberately general; the detailed, sourced week-by-week
// guide arrives in Milestone 2. Nothing here diagnoses or prescribes.
export const TRIMESTER = {
  1: {
    title: "First trimester (weeks 1 to 13)",
    baby: "In these early weeks your baby's organs and body systems begin to form. Everything is happening very fast, even though you may not look pregnant yet.",
    you: "Tiredness, nausea and mood changes are common. Every pregnancy is different, so what you feel may not match anyone else's.",
    prepare: [
      { title: "Book your first antenatal check-up", note: "Ask your doctor, midwife or clinic when to come in." },
      { title: "Write down questions for your healthcare provider", note: "Include anything about food, supplements, work and exercise." },
      { title: "Choose where you would like to receive care", note: "Public clinic, private doctor or midwife: find out what each involves." },
    ],
  },
  2: {
    title: "Second trimester (weeks 14 to 27)",
    baby: "Your baby is growing steadily, and many parents start to feel movement during this stage. Your provider will tell you what to expect at your check-ups.",
    you: "Many people find energy returns in this stage, though aches, heartburn and sleep changes are common. Rest when you can.",
    prepare: [
      { title: "Look into antenatal classes", note: "Ask your clinic or hospital what they offer." },
      { title: "Talk to your employer about maternity leave", note: "Find out what your contract and policies say." },
      { title: "Start your baby essentials list", note: "Begin with sleeping, feeding and transport." },
    ],
  },
  3: {
    title: "Third trimester (week 28 onwards)",
    baby: "Your baby continues to grow and prepares for life outside the womb. Your provider will tell you how often to attend check-ups from here.",
    you: "You may feel heavier and more tired, and sleep can be harder. Ask your provider what is normal for you and when to call.",
    prepare: [
      { title: "Pack your hospital bag", note: "Include your ID, clinic card and phone charger." },
      { title: "Plan how you will get to the hospital", note: "Have a backup plan and keep fuel in the car." },
      { title: "Ask your provider when to come in", note: "Know who to phone, day or night, and what signs to watch for." },
    ],
  },
};

export const POSTNATAL = {
  early: {
    title: "The first weeks",
    text: "Newborns feed and sleep in short stretches around the clock, and every baby is different. Rest when you can and accept help.",
    prepare: [
      { title: "Book your postnatal check-up", note: "Ask when yours and your baby's check-ups should happen." },
      { title: "Ask your clinic about your baby's immunisation visits", note: "Keep your baby's Road to Health card safe." },
      { title: "Plan who can help with meals and chores", note: "Asking for help is part of the plan, not a failure." },
    ],
  },
  later: {
    title: "Growing and changing",
    text: "Babies grow and develop at their own pace. Write down anything you want to ask at your next check-up.",
    prepare: [
      { title: "Keep up with your baby's clinic visits", note: "Add each appointment to your calendar." },
      { title: "Make time for your own check-up and rest", note: "Your wellbeing matters too." },
    ],
  },
};

export const SECTIONS = [
  { id: "pregnancy", short: "Pregnancy", label: "My Pregnancy", icon: "pregnancy", route: "#/pregnancy" },
  { id: "doula", short: "Doula", label: "My Virtual Doula", icon: "doula", route: "#/doula" },
  { id: "planner", short: "Planner", label: "Baby Planner", icon: "planner", route: "#/planner" },
  { id: "budget", short: "Budget", label: "My Budget", icon: "budget", route: "#/budget" },
  { id: "baby", short: "Baby", label: "My Baby", icon: "baby", route: "#/baby" },
  { id: "journey", short: "Journey", label: "My Journey", icon: "journey", route: "#/journey" },
  { id: "calendar", short: "Calendar", label: "My Calendar", icon: "calendar", route: "#/calendar" },
  { id: "settings", short: "Help", label: "Help & Settings", icon: "settings", route: "#/settings" },
];

