/* eslint-disable @typescript-eslint/no-require-imports */
// Local-only fallback when a local network DNS refuses *.aws.neon.tech lookups.
const dns = require("node:dns");

const originalLookup = dns.lookup;
const resolver = new dns.Resolver();
resolver.setServers(["8.8.8.8", "1.1.1.1"]);

dns.lookup = function lookupWithFallback(hostname, options, callback) {
  if (typeof options === "function") {
    callback = options;
    options = {};
  }
  return originalLookup.call(this, hostname, options, (err, address, family) => {
    if (err && typeof hostname === "string" && hostname.endsWith(".neon.tech")) {
      const wantAll = Boolean(options && options.all);
      resolver.resolve4(hostname, (rErr, addrs) => {
        if (rErr || !addrs || addrs.length === 0) {
          return callback(err, address, family);
        }
        if (wantAll) {
          return callback(
            null,
            addrs.map((a) => ({ address: a, family: 4 }))
          );
        }
        return callback(null, addrs[0], 4);
      });
      return;
    }
    return callback(err, address, family);
  });
};
