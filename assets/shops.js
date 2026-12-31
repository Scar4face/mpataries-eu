/* Τα καταστήματα που διαβάζει η εφαρμογή. Κάθε εγγραφή λέει πώς διαβάζεται το κατάστημα και τι βρέθηκε στην έρευνα (30/12/2026). */
(function (root) {
'use strict';

var SHOPS = [
  {
    id: 'basengreen', cn: true, geo: true, name: 'BasenGreen', type: 'woo', host: 'www.basengreen.com', brand: 'BasenGreen', cur: 'EUR',
    cats: /EU warehouse|Spain Warehouse/i, eu: 'all', from: 'Πολωνία',
    pay: ['card', 'paypal', 'klarna', 'bank'], warranty: 10,
    pros: ['Τα μεταφορικά και οι φόροι είναι μέσα στην τιμή (DDP).'],
    cons: [],
    ship: 'Στέλνει από Πολωνία ή Ισπανία. Για Δανία και Ρουμανία ζητά επιπλέον ΦΠΑ 21%, για Ελλάδα όχι.'
  },
  {
    id: 'datouboss', cn: true, name: 'Datouboss', type: 'shopify', host: 'www.datouboss.com', brand: 'Datouboss', cur: 'EUR',
    eu: 'all', from: 'αποθήκη στην Ευρώπη', page: true, codes: ['CG12', 'CHR12'],
    pay: ['card', 'paypal', 'klarna', 'shoppay', 'applepay', 'googlepay'], warranty: 5, returns: 30,
    pros: ['30 ημέρες επιστροφή.'],
    cons: ['Αν το επιστρέψεις χωρίς ελάττωμα, πληρώνεις εσύ τα μεταφορικά της επιστροφής.'],
    ship: 'Οι μεγάλες μπαταρίες πάνε με φορτηγό, περίπου 15 εργάσιμες. Οι όροι του γράφουν ότι για Ελλάδα μπορεί να ζητήσει μέρος των μεταφορικών. Το καλάθι δείχνει αν ισχύει για τον Τ.Κ. σου.',
    news: 'Με εγγραφή στο newsletter δίνει κουπόνι 5-8% για την πρώτη παραγγελία.'
  },
  {
    id: 'wattcycle', cn: true, name: 'WattCycle', type: 'shopify', host: 'eu.wattcycle.com', brand: 'WattCycle', cur: 'EUR',
    eu: 'all', from: 'Γερμανία', page: true, codes: ['5Christmas'],
    pay: ['card', 'paypal', 'klarna', 'shoppay', 'applepay', 'googlepay'], warranty: 10, returns: 30,
    pros: ['ΦΠΑ και μεταφορικά μέσα στην τιμή.', 'Εγγύηση 5+5 χρόνια.'],
    cons: ['Αν το επιστρέψεις χωρίς ελάττωμα, πληρώνεις τα μεταφορικά και για τις δύο διαδρομές.'],
    ship: 'Παράδοση 2-7 εργάσιμες. Οι φθηνότερες τιμές «παραλαβής» ισχύουν μόνο αν πας στην αποθήκη στη Γερμανία, γι\' αυτό δεν τις μετράμε.'
  },
  {
    id: 'easun', cn: true, name: 'EASUN POWER', type: 'shopify', host: 'www.easunpower.com', brand: 'EASUN', cur: 'EUR',
    eu: 'all', from: 'Πολωνία', page: true, klip: true, codes: [],
    pay: ['card', 'paypal', 'klarna'], warranty: 10, returns: 30, sameBrand: true,
    pros: ['Ίδια μάρκα με το inverter σου, άρα ένας προμηθευτής για όλα.', '30 ημέρες επιστροφή.'],
    cons: [],
    ship: 'Στέλνει από Πολωνία με μεταφορική παλέτας (Raben, Kuehne+Nagel κ.ά.), περίπου 8-14 εργάσιμες.',
    news: 'Με εγγραφή στο newsletter δίνει κουπόνι 12%. Αξίζει να το δοκιμάσεις πριν πληρώσεις.'
  },
  {
    id: 'deligreencs', cn: true, name: 'Deligreen', type: 'shopify', host: 'deligreencs.com', brand: 'Deligreen', cur: 'USD',
    eu: 'default', from: 'Πολωνία', codes: [],
    pay: ['card', 'bank', 'paypal', 'googlepay', 'applepay'], payNote: 'Η κατάθεση γίνεται μετά από συνεννόηση με τις πωλήσεις τους.', warranty: 10, returns: 14,
    pros: ['Δωρεάν αποστολή στην πόρτα χωρίς επιπλέον φόρο.', 'Εξυπηρέτηση για την Ευρώπη από Πολωνία.'],
    cons: ['Αν το επιστρέψεις χωρίς ελάττωμα, πληρώνεις εσύ τα μεταφορικά της επιστροφής.'],
    ship: 'Στέλνει από την αποθήκη της στην Πολωνία.'
  },
  {
    id: 'deligreencharger', cn: true, name: 'Deligreen Charger Store', type: 'shopify', host: 'deligreencharger.com', brand: 'Deligreen', cur: 'USD',
    eu: 'variant', from: 'Πολωνία', codes: [],
    pay: ['card', 'paypal'],
    pros: ['Δωρεάν αποστολή, φόροι μέσα στην τιμή.'],
    cons: ['Δεύτερο κατάστημα της Deligreen. Σύγκρινέ το με το επίσημο deligreencs.com.'],
    ship: 'Στέλνει από Πολωνία, περίπου 3-7 εργάσιμες.'
  },
  {
    id: 'deligreenbattery', cn: true, name: 'Deligreen Battery', type: 'shopify', host: 'deligreenbattery.com', brand: 'Deligreen', cur: 'USD',
    collection: 'eu-warehouse', eu: 'default', from: 'Πολωνία', codes: [],
    pay: ['card', 'paypal'],
    pros: ['Δωρεάν αποστολή από αποθήκη Ευρώπης.'],
    cons: ['Συνήθως ακριβότερο από το deligreencs.com για το ίδιο προϊόν.'],
    ship: 'Στέλνει από αποθήκη Ευρώπης.'
  },
  {
    id: 'hakadi', cn: true, name: 'Hakadi', type: 'shopify', host: 'hakadibattery.com', brand: 'Hakadi', cur: 'USD',
    eu: 'variant', from: 'Πολωνία', codes: ['HAKADI'],
    pay: ['card', 'paypal'], returns: 30,
    pros: ['Μεταφορικά και φόροι μέσα στην τιμή.'],
    cons: ['Το ίδιο προϊόν έχει επιλογές από Ευρώπη και από Κίνα. Διάλεξε αυτή που γράφει EU STOCK.'],
    ship: 'Στέλνει από Πολωνία, 7-10 ημέρες.'
  },
  {
    id: 'tewaycell', cn: true, name: 'Tewaycell', type: 'shopify', host: 'tewaycell.com', brand: 'Tewaycell', cur: 'EUR',
    eu: 'variant', from: 'Γερμανία ή Πολωνία', codes: [],
    pay: ['card', 'paypal', 'klarna', 'googlepay'], returns: 14,
    pros: ['Γράφει καθαρά ότι στέλνει Ελλάδα, με φόρους και μεταφορικά μέσα στην τιμή.'],
    cons: ['Επιστροφή μόνο 14 ημέρες, με δικά σου μεταφορικά αν δεν υπάρχει ελάττωμα.'],
    ship: 'Παράδοση 3-7 εργάσιμες από Γερμανία ή Πολωνία.'
  },
  {
    id: 'humsienk', cn: true, name: 'Humsienk', type: 'shopify', host: 'eu.humsienk.com', brand: 'Humsienk', cur: 'EUR',
    eu: 'all', from: 'αποθήκη στην Ευρώπη', page: true, codes: ['WPREADY5'],
    pay: ['card', 'paypal', 'shoppay', 'applepay', 'googlepay'], warranty: 5, returns: 30,
    pros: ['Φόροι και μεταφορικά μέσα στην τιμή.', '30 ημέρες επιστροφή.'],
    cons: ['Αν το επιστρέψεις χωρίς ελάττωμα, πληρώνεις εσύ τα μεταφορικά.'],
    ship: 'Στέλνει από αποθήκη Ευρώπης.',
    news: 'Με εγγραφή στο newsletter δίνει κουπόνι 5% για την πρώτη παραγγελία.'
  },
  {
    id: 'anenji', cn: true, name: 'Anenji Solar', type: 'shopify', host: 'anenjisolar.com', brand: 'Anenji', cur: 'USD',
    eu: 'default', from: 'Πολωνία', codes: [],
    pay: ['card', 'paypal'], warranty: 10, returns: 15,
    pros: ['Στέλνει από Πολωνία μέσα σε 48 ώρες, χωρίς ΦΠΑ ή δασμό στην παράδοση.'],
    cons: ['Επιστροφή μόνο 15 ημέρες.'],
    ship: 'Στέλνει από Πολωνία.'
  },
  {
    id: 'nkon', name: 'NKON', type: 'magento', host: 'www.nkon.nl', store: 'en', brand: '', cur: 'EUR',
    eu: 'all', from: 'Ολλανδία', stable: true, codes: [],
    pay: ['bank', 'card', 'paypal'], payNote: 'Στο PayPal χρεώνει 2% παραπάνω.',
    pros: ['Ολλανδικό κατάστημα με φυσική έδρα και πολλές γνωστές μάρκες.', 'Ευρωπαϊκή εταιρεία, άρα πιο εύκολα διεκδικείς τα δικαιώματά σου αν κάτι πάει στραβά.'],
    cons: ['Τα μεταφορικά για Ελλάδα χρεώνονται χωριστά και είναι αρκετά.'],
    ship: 'Στέλνει από Ολλανδία. Η τιμή έχει μέσα τον ολλανδικό ΦΠΑ 21%. Για μπαταρία πάνω από 70 κιλά ρώτησέ τους πριν πληρώσεις αν ισχύει το φθηνό DHL Economy ή αν θα πάει με παλέτα.'
  },
  {
    id: 'blackoutsolar', name: 'BlackoutSolar', type: 'shopify', host: 'blackoutsolar.at', brand: '', cur: 'EUR',
    eu: 'all', from: 'Αυστρία', vat: 'extra', stable: true, collection: 'stromspeicher-niedervolt', codes: [],
    pay: ['card', 'paypal', 'klarna', 'applepay', 'googlepay'], returns: 14,
    pros: ['Αυστριακό κατάστημα με γνωστές μάρκες (Deye, Felicity, Pytes).'],
    cons: ['Παράδοση μόνο ως το πεζοδρόμιο. Χρειάζεσαι βοήθεια, είναι πάνω από 100 κιλά.', 'Στην επιστροφή πληρώνεις εσύ τα μεταφορικά.'],
    ship: 'Παράδοση 4-8 εργάσιμες, ως το πεζοδρόμιο. Στην τιμή του καταστήματος προσθέτουμε τον ΦΠΑ της χώρας σου, όπως γράφουν οι όροι του.'
  },
  {
    id: 'electron', name: 'Electron Stores', type: 'woo', host: 'www.electron-stores.gr', brand: '', cur: 'EUR',
    eu: 'all', from: 'Ελλάδα', stable: true, shipAsk: true, gr: true,
    pay: ['bank'],
    pros: ['Ελληνικό κατάστημα, εγγύηση και επικοινωνία στα ελληνικά.', 'Ο ΦΠΑ είναι μέσα στην τιμή.'],
    cons: ['Πληρωμή μόνο με τραπεζική κατάθεση.'],
    ship: 'Το καλάθι γράφει «Μεταφορική 0 €» χωρίς να λέει ότι είναι δωρεάν. Ρώτα πριν πληρώσεις αν τη χρεώνεσαι στην παραλαβή.'
  },
  {
    id: 'aelion', name: 'Aelion Shop', type: 'woo', host: 'aelionshop.gr', brand: '', cur: 'EUR',
    eu: 'all', from: 'Ελλάδα', stable: true, gr: true,
    pay: ['bank', 'card'],
    pros: ['Ελληνικό κατάστημα, εγγύηση και επικοινωνία στα ελληνικά.', 'Ο ΦΠΑ είναι μέσα στην τιμή.'],
    cons: [],
    shipAsk: true, ship: 'Πάνω από 15 κιλά στέλνει με μεταφορική και την πληρώνεις εσύ στην παραλαβή.'
  },
  {
    id: 'proportal', name: 'Pro Portal', type: 'woo', host: 'proportal.gr', brand: '', cur: 'EUR',
    eu: 'all', from: 'Ελλάδα', stable: true, gr: true,
    pay: ['card', 'klarna'],
    pros: ['Ελληνικό κατάστημα με δωρεάν μεταφορική στο καλάθι.', 'Ο ΦΠΑ είναι μέσα στην τιμή.'],
    cons: [],
    ship: 'Το καλάθι δίνει δωρεάν μεταφορική για τον Τ.Κ. σου.'
  },
  {
    id: 'eshops', name: 'eshops.gr', type: 'woo', host: 'www.eshops.gr', brand: '', cur: 'EUR',
    eu: 'all', from: 'Ελλάδα', stable: true, gr: true,
    pay: ['bank', 'card'],
    pros: ['Ελληνικό κατάστημα, εγγύηση και επικοινωνία στα ελληνικά.'],
    cons: ['Στη σελίδα του οι τιμές είναι χωρίς ΦΠΑ. Εδώ βλέπεις την τιμή με ΦΠΑ.'],
    ship: 'Τα μεταφορικά δεν είναι μέσα στην τιμή. Θέλει τηλέφωνο για να μάθεις το κόστος.'
  }
];

/* Καταστήματα που σήμερα δεν έχουν κάτι για εσένα. Η εφαρμογή τα ξαναελέγχει κάθε εβδομάδα και αν αρχίσουν να στέλνουν μπαίνουν μόνα τους. */
var CANDIDATES = [
  { id: 'ecoworthy', name: 'ECO-WORTHY', type: 'shopify', host: 'de.eco-worthy.com', brand: 'ECO-WORTHY', cur: 'EUR', eu: 'all', from: 'Γερμανία', pay: ['card', 'paypal'], warranty: 10 },
  { id: 'vatrer', name: 'Vatrer Power', type: 'shopify', host: 'www.vatrerpower.com', brand: 'Vatrer', cur: 'USD', eu: 'variant', from: 'αποθήκη στην Ευρώπη', pay: ['card', 'paypal'] },
  { id: 'litime', name: 'LiTime', type: 'shopify', host: 'www.litime.de', brand: 'LiTime', cur: 'EUR', eu: 'all', from: 'Γερμανία', pay: ['card', 'paypal'] },
  { id: 'redodo', name: 'Redodo', type: 'shopify', host: 'www.redodopower.de', brand: 'Redodo', cur: 'EUR', eu: 'all', from: 'Γερμανία', pay: ['card', 'paypal'] },
  { id: 'powerqueen', name: 'Power Queen', type: 'shopify', host: 'www.ipowerqueen.de', brand: 'Power Queen', cur: 'EUR', eu: 'all', from: 'Γερμανία', pay: ['card', 'paypal'] },
  { id: 'lanpwr', name: 'LANPWR', type: 'shopify', host: 'eu.lanpwr.com', brand: 'LANPWR', cur: 'EUR', eu: 'all', from: 'αποθήκη στην Ευρώπη', pay: ['card', 'paypal'] },
  { id: 'powmr', name: 'PowMr', type: 'shopify', host: 'powmr.com', brand: 'PowMr', cur: 'USD', eu: 'default', from: 'αποθήκη στην Ευρώπη', pay: ['card', 'paypal'] },
  { id: 'fairdeal', name: 'FairDeal', type: 'shopify', host: 'fairdeal.at', brand: '', cur: 'EUR', eu: 'all', from: 'Αυστρία', vat: 'extra', pay: ['card', 'paypal'] }
];

root.SHOPS = SHOPS;
root.CANDIDATES = CANDIDATES;
if (typeof module !== 'undefined' && module.exports) module.exports = { SHOPS: SHOPS, CANDIDATES: CANDIDATES };
})(typeof window !== 'undefined' ? window : globalThis);
