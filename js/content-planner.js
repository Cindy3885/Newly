// Default checklists and a name list. Everything is editable by the user. Priorities: e = essential, n = nice to have.
export const BABY_CATS = ["Sleeping", "Clothing", "Feeding", "Bathing and hygiene", "Nappy changing", "Health and safety", "Transport", "Nursery", "General newborn essentials"];
export const BIRTH_CATS = ["Hospital bag: for you", "Hospital bag: for baby", "Hospital bag: for your partner", "Important documents", "Contact information", "Transport arrangements", "Birth plan notes", "Practical preparation"];
export const SHOWER_CATS = ["Planning", "Food and drink", "Decorations and games", "On the day"];

const B = (cat, list) => list.map(([name, p = "e"]) => ({ category: cat, name, priority: p === "e" ? "essential" : p === "n" ? "nice" : "luxury" }));
export const BABY_DEFAULTS = [
  ...B("Sleeping", [["Cot or bassinet"], ["Firm, flat mattress that fits snugly"], ["Fitted sheets (2 or 3)"], ["Light blankets or sleeping bags"], ["Swaddles or wraps", "n"], ["Baby monitor", "n"], ["Night light", "n"]]),
  ...B("Clothing", [["Vests or bodysuits (5 to 7)"], ["Sleepsuits (5 to 7)"], ["Beanies and socks"], ["Mittens", "n"], ["Going-home outfit"], ["Warm jacket or cardigan"], ["Sun hat", "n"]]),
  ...B("Feeding", [["Burp cloths or muslins"], ["Bibs"], ["Nursing pillow", "n"], ["Nursing bras and breast pads"], ["Breast pump", "n"], ["Bottles and teats"], ["Bottle brush and steriliser or sterilising method"], ["Formula, if you plan to use it"]]),
  ...B("Bathing and hygiene", [["Baby bath or tub"], ["Soft towels with hoods"], ["Soft washcloths"], ["Gentle baby wash"], ["Baby nail clippers or file"], ["Soft hairbrush", "n"]]),
  ...B("Nappy changing", [["Nappies (newborn size)"], ["Wipes or cotton wool"], ["Nappy rash cream"], ["Changing mat"], ["Nappy bin or bags"], ["Nappy bag for outings", "n"]]),
  ...B("Health and safety", [["Digital thermometer"], ["Baby nasal aspirator or saline", "n"], ["Your baby's Road to Health book"], ["Smoke alarm checked"], ["First aid kit"], ["Emergency numbers on the fridge"]]),
  ...B("Transport", [["Car seat that fits your car, installed"], ["Pram or stroller", "n"], ["Baby carrier or sling", "n"], ["Car window shades", "n"]]),
  ...B("Nursery", [["Chest of drawers or storage"], ["Comfortable chair for feeding", "n"], ["Curtains that darken the room", "n"], ["Safety check of the room"]]),
  ...B("General newborn essentials", [["Soft toys or a mobile", "n"], ["Play mat", "n"], ["Dummies, if you plan to use them", "n"], ["Photo album or memory box", "n"]]),
];
export const BIRTH_DEFAULTS = [
  ...["ID and clinic card", "Maternity Case Record (your pregnancy notes)", "Medical aid card, if you have one", "Comfortable clothes and a nightie", "Slippers or socks", "Toiletries and lip balm", "Maternity pads", "Nursing bra and breast pads", "Phone and charger", "Snacks and a water bottle"].map((n) => ({ category: "Hospital bag: for you", name: n })),
  ...["Going-home outfit", "Vests and sleepsuits (2 or 3 each)", "Newborn nappies and wipes", "Soft blanket", "Beanie and socks", "Car seat fitted in the car"].map((n) => ({ category: "Hospital bag: for baby", name: n })),
  ...["Snacks and a drink", "Change of clothes", "Phone and charger", "Cash or card for parking"].map((n) => ({ category: "Hospital bag: for your partner", name: n })),
  ...["ID documents", "Clinic card and Maternity Case Record", "Medical aid or hospital pre-registration papers", "Hospital admission forms, if any", "Copy of your birth plan notes"].map((n) => ({ category: "Important documents", name: n })),
  ...["Write down your clinic's number and after-hours number", "Hospital's labour ward number", "Your partner or support person's number", "Who to call after the birth"].map((n) => ({ category: "Contact information", name: n })),
  ...["Know the route to the hospital", "Plan who will drive you, day or night", "A backup plan if that person is unavailable", "Fuel in the car", "Car seat installed"].map((n) => ({ category: "Transport arrangements", name: n })),
  ...["Write your birth preferences and talk them through with your provider", "Decide who you want with you"].map((n) => ({ category: "Birth plan notes", name: n })),
  ...["Arrange care for other children or pets", "Cook and freeze some meals", "Arrange time off work", "Ask a friend or family to help in the first weeks"].map((n) => ({ category: "Practical preparation", name: n })),
];
export const SHOWER_DEFAULTS = [
  ...["Choose a date and time", "Decide the budget", "Choose a venue", "Write the guest list", "Send invitations"].map((n) => ({ category: "Planning", name: n })),
  ...["Plan food and drinks", "Check for guests' allergies"].map((n) => ({ category: "Food and drink", name: n })),
  ...["Choose a theme", "Plan one or two games", "Arrange a place for gifts"].map((n) => ({ category: "Decorations and games", name: n })),
  ...["Thank-you notes or a list of who gave what", "Photographs", "Tidy up and return anything borrowed"].map((n) => ({ category: "On the day", name: n })),
];

// [name, group]: g = girl, b = boy, n = neutral. A starter list; users can add their own.
const raw = "Aaliyah g|Abigail g|Adele g|Amahle g|Amara g|Amelia g|Anathi n|Anele n|Aphiwe n|Ava g|Ayanda n|Bianca g|Buhle n|Camille g|Charlotte g|Chloe g|Claire g|Dineo n|Elena g|Ella g|Emma g|Esme g|Eva g|Fatima g|Freya g|Grace g|Hannah g|Isabella g|Isla g|Jade g|Jana g|Josephine g|Karabo n|Kayla g|Keabetswe n|Lerato n|Lily g|Lindiwe g|Lisa g|Luna g|Lwazi n|Mia g|Milla g|Naledi g|Nandi g|Naomi g|Nia g|Nomsa g|Olivia g|Palesa g|Rebecca g|Ruby g|Sage n|Sarah g|Sipho n|Sofia g|Sophie g|Thandi g|Thando n|Thandeka g|Tshepo n|Zahra g|Zoe g|Aiden b|Alex n|Aaron b|Adam b|Alexander b|Andile b|Ben b|Benjamin b|Caleb b|Charles b|Daniel b|David b|Dylan b|Elijah b|Ethan b|Gabriel b|Henry b|Isaac b|Jacob b|James b|Jayden b|Joshua b|Jonathan b|Kabelo b|Kagiso n|Kyle b|Lebo n|Liam b|Lucas b|Luke b|Lungile n|Matthew b|Mpho n|Michael b|Nathan b|Noah b|Oliver b|Oscar b|Owen b|Pieter b|Reece b|Riley n|Samuel b|Sibusiso b|Siyabonga b|Tebogo n|Theo b|Thabo b|Thomas b|Tristan b|William b|Xander b|Zachary b|Zane b|Zinhle g|Zodwa g|Jaco b|Juan b|Marlize g|Annelie g|Anri g|Dirk b|Christiaan b|Johan b|Elmarie g|Riaan b|Willem b|Hendrik b|Ilze g|Karien g|Wian b|Ayabonga n|Lethabo n|Neo n|Onalenna n|Refilwe n|Rethabile n|Tumelo n|Unathi n".split("|");
export const NAMES = raw.map((s) => { const i = s.lastIndexOf(" "); return { name: s.slice(0, i), g: s.slice(i + 1) }; }).sort((a, b) => a.name.localeCompare(b.name));
