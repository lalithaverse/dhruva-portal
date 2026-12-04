// Dhruva Mentoring Portal — settings
// ---------------------------------------------------------------
// 1. Leave "firebase" empty to run in DEMO mode (answers stay in the browser).
// 2. Paste your Firebase web-app config below to switch to LIVE mode.
//    (Firebase console > Project settings > Your apps > Web app > SDK setup and configuration > Config)
//    These values are safe to publish: data is protected by firestore.rules, not by hiding this file.

window.DHRUVA_CONFIG = {
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  },

  // Short user IDs (e.g. "rprakash") are turned into logins like rprakash@dhruva.peopleverse.in.
  // Create users in Firebase with exactly that form. Users can also sign in with a full email address.
  userDomain: "dhruva.peopleverse.in",

  // Accounts that see the Mentor view. Must match the list in firestore.rules.
  mentors: ["mentor"]
};
