"use strict";
// Who gets the finished page, and the server rules that send them to the reader. People never match: no name here is one
// that a real person's in-app browser carries (plain "pinterest", "viber", "tumblr").
const ROBOTS = [
  "googlebot", "google-inspectiontool", "googleother", "adsbot-google", "apis-google", "mediapartners-google", "storebot-google", "bingbot",
  "bingpreview", "adidxbot", "duckduckbot", "slurp", "baiduspider", "sogou", "yandexbot", "yandeximages",
  "applebot", "petalbot", "seznambot", "naverbot", "yeti", "mail.ru_bot", "facebookexternalhit", "facebookcatalog",
  "facebookbot", "facebot", "meta-externalagent", "twitterbot", "linkedinbot", "pinterestbot", "pinterest/0.", "redditbot",
  "slackbot", "slack-imgproxy", "discordbot", "telegrambot", "whatsapp", "skypeuripreview", "embedly", "iframely",
  "gptbot", "oai-searchbot", "chatgpt-user", "claudebot", "claude-user", "claude-searchbot", "claude-web", "anthropic-ai",
  "perplexitybot", "perplexity-user", "youbot", "amazonbot", "ccbot", "diffbot", "cohere-ai", "w3c_validator",
  "validator.nu",
];
const READER = "http://127.0.0.1:3120";
const names = () => ROBOTS.map((r) => r.replace(/[.\\]/g, "\\$&")).join("|");

/** For .htaccess, right after "RewriteEngine On". Needs Apache's mod_proxy and mod_proxy_http. */
const apache = (reader = READER) => `# Search engines, link previews and AI assistants get the finished page from the LumenJS reader (lm reader).
RewriteCond %{HTTP_USER_AGENT} (${names()}) [NC]
RewriteCond %{HTTP:X-RX-Render} ^$
RewriteCond %{REQUEST_URI} (^/sitemap\\.xml$|/[^./]*$)
RewriteRule ^(.*)$ ${reader}/$1 [P,L]
`;

/** For nginx: one part for the http block, one for the site's server block. If the reader is down, the site answers itself. */
const nginx = (reader = READER) => `# Search engines, link previews and AI assistants get the finished page from the LumenJS reader (lm reader).
# People never pass through it. If the reader is down, robots get the site's own answer.

# 1. In the http block (for example a file in /etc/nginx/conf.d/):
map $http_user_agent $lm_robot {
    default 0;
    "~*(${names()})" 1;
}
map $uri $lm_page {
    default 0;
    /sitemap.xml 1;
    "~/[^./]*$" 1;
}
map "$lm_robot$lm_page$http_x_rx_render" $lm_read {
    default 0;
    "11" 1;
}

# 2. In the site's server block:
#
#    error_page 418 = @lm_reader;
#    recursive_error_pages on;
#    if ($lm_read) { return 418; }
#    location @lm_reader {
#        proxy_pass ${reader};
#        proxy_set_header Host $http_host;
#        proxy_connect_timeout 2s;
#        proxy_read_timeout 25s;
#        error_page 502 504 = @lm_site;
#    }
#    location @lm_site { try_files $uri $uri.html $uri/index.html /index.html; }
`;

/** For .htaccess on plain PHP hosting (Apache or LiteSpeed): no mod_proxy, no Node. Robots go to reader.php. */
const apachePhp = () => `# Search engines, link previews and AI assistants get the finished page through reader.php.
RewriteCond %{HTTP_USER_AGENT} (${names()}) [NC]
RewriteCond %{HTTP:X-RX-Render} ^$
RewriteCond %{REQUEST_URI} (^/sitemap\\.xml$|/[^./]*$)
RewriteRule ^ reader.php [L]
`;
/** An http(s) address with nothing after the name and port, or "". */
const address = (a) => { a = String(a || "").replace(/\/+$/, ""); return /^https?:\/\/[\w.:[\]-]+$/.test(a) ? a : ""; };
const php = (reader = READER) => require("fs").readFileSync(require("path").join(__dirname, "reader.php"), "utf8").replace("__READER__", () => reader);

module.exports = { ROBOTS, READER, apache, nginx, apachePhp, address, php };
