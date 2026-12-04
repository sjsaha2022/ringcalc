// The service worker's old name. ringcalc's worker is now offline.js; pages from build 30 on
// register that. A browser still registered here loads the same worker through this file.
importScripts('offline.js');
