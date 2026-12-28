<?php
/**
 * LumenJS page reader for plain PHP hosting (Apache or LiteSpeed, PHP 7.2+). The .htaccess rule sends only search engines,
 * link previews and AI assistants here; people never pass through it.
 * It asks a LumenJS reader (`lm reader`, on any server of yours) for the finished page and keeps a copy in .lm-reader/.
 * While the reader is away, robots get the kept copy, or the site's own page: never an error.
 */
const READER = '__READER__';
const KEEP_MAX = 3000;       // kept pages
const DIR = __DIR__ . '/.lm-reader';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'GET' && $method !== 'HEAD') { http_response_code(405); exit; }
$uri = $_SERVER['REQUEST_URI'] ?? '/';
$path = rawurldecode((string) parse_url('http://x' . $uri, PHP_URL_PATH)) ?: '/';
if ($uri === '' || $uri[0] !== '/' || strncasecmp($path, '/reader.php', 11) === 0) { http_response_code(404); exit; }
$host = strtolower(preg_replace('/[^A-Za-z0-9.:-]/', '', $_SERVER['HTTP_HOST'] ?? ''));
$agent = preg_replace('/[^\x20-\x7e]/', '', $_SERVER['HTTP_USER_AGENT'] ?? '');

$file = DIR . '/' . sha1($host . $uri) . '.json';
$kept = is_file($file) ? json_decode((string) @file_get_contents($file), true) : null;
if (!is_array($kept) || !isset($kept['status'], $kept['at'], $kept['body'])) $kept = null;

// A link being shared shows the page as it is now (2 minutes); a search engine may get a copy up to 10 minutes old.
$shared = preg_match('/facebook|facebot|meta-external|whatsapp|twitterbot|telegram|linkedin|slack|discord|skype|pinterest/i', $agent);
if (!$kept || time() - $kept['at'] > ($shared ? 120 : 600)) {
    $new = ask(READER . $uri, $host, $agent, $kept ? 8 : 20);
    if ($new) {
        $kept = $new;
        if ($new['status'] !== 302 && strlen($uri) <= 300) keep($file, $new);
    } elseif ($kept && time() - $kept['at'] > 30 * 86400) {
        $kept = null;        // a month old: the site's own page is closer to the truth
    }
}

header('Vary: User-Agent');
header('Cache-Control: no-cache');
if ($kept) {
    http_response_code($kept['status']);
    header('X-LumenJS-Reader: 1');
    if (!empty($kept['location'])) { header('Location: ' . $kept['location']); exit; }
    header('Content-Type: ' . $kept['type']);
    if ($method === 'GET') echo $kept['body'];
    exit;
}

// No reader and no copy: what the site itself has for this address.
$root = realpath(__DIR__);
$p = rtrim($path, '/');
foreach ($path === '/sitemap.xml' ? ['/sitemap.xml'] : [$p . '.html', $p . '/index.html', '/index.html'] as $f) {
    $real = realpath($root . $f);
    if (!$real || strpos($real, $root . DIRECTORY_SEPARATOR) !== 0 || !is_file($real)) continue;
    header('Content-Type: ' . (substr($real, -4) === '.xml' ? 'application/xml' : 'text/html') . '; charset=utf-8');
    if ($method === 'GET') readfile($real);
    exit;
}
http_response_code(404);

function ask($url, $host, $agent, $seconds)
{
    $send = ['X-Forwarded-Host: ' . $host, 'User-Agent: ' . $agent, 'Accept: text/html,application/xml'];
    $head = [];
    if (function_exists('curl_init')) {
        $c = curl_init($url);
        curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => $send, CURLOPT_CONNECTTIMEOUT => 3, CURLOPT_TIMEOUT => $seconds,
            CURLOPT_HEADERFUNCTION => function ($c, $l) use (&$head) { $head[] = trim($l); return strlen($l); }]);
        $body = curl_exec($c);
        $status = (int) curl_getinfo($c, CURLINFO_HTTP_CODE);
    } else {
        $body = @file_get_contents($url, false, stream_context_create(['http' => ['header' => implode("\r\n", $send), 'timeout' => $seconds, 'ignore_errors' => true, 'follow_location' => 0]]));
        $head = function_exists('http_get_last_response_headers') ? (http_get_last_response_headers() ?: []) : ($http_response_header ?? []);
        $status = preg_match('/^HTTP\/\S+ (\d{3})/', $head[0] ?? '', $m) ? (int) $m[1] : 0;
    }
    $type = $to = '';
    foreach ($head as $h) {
        if (stripos($h, 'content-type:') === 0) $type = trim(substr($h, 13));
        if (stripos($h, 'location:') === 0) $to = trim(substr($h, 9));
    }
    if (in_array($status, [301, 302, 307, 308], true) && $to !== '') return ['status' => 302, 'at' => time(), 'type' => '', 'body' => '', 'location' => $to];
    if (!is_string($body) || $body === '' || !in_array($status, [200, 404], true) || !preg_match('#^(text/html|application/xml|text/xml)#i', $type)) return null;
    return ['status' => $status, 'at' => time(), 'type' => $type, 'body' => $body];
}

function keep($file, $page)
{
    if (!is_dir(DIR)) {
        if (!@mkdir(DIR, 0755)) return;
        @file_put_contents(DIR . '/.htaccess', "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
    }
    if (!is_file($file) && count((array) glob(DIR . '/*.json')) >= KEEP_MAX) {
        foreach (glob(DIR . '/*.json') as $f) if (filemtime($f) < time() - 7 * 86400) @unlink($f);
        if (count((array) glob(DIR . '/*.json')) >= KEEP_MAX) return;
    }
    $tmp = $file . '.' . getmypid();
    $json = json_encode($page, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($json && @file_put_contents($tmp, $json) !== false) @rename($tmp, $file);
}
