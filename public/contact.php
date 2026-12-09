<?php
// Contact form → e-mail to info@. Called by src/components/Contact.astro (PUBLIC_FORM_ENDPOINT=/contact.php at build).
// Runs on the GreenGeeks hosting (same approach as the IDA site). gameeverstudio.com's SPF lists this server and
// it signs with DKIM, so mail sent "from" web@gameeverstudio.com reaches the Google Workspace inbox.
// GitHub Pages has no PHP: the preview build leaves PUBLIC_FORM_ENDPOINT empty and the form opens the visitor's mail app.

const TO   = 'info@gameeverstudio.com';
const FROM = 'web@gameeverstudio.com';
const MAX_PER_HOUR = 5; // messages per IP

header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');

function done($code, $msg) {
  http_response_code($code);
  echo json_encode(['ok' => $code === 200, 'msg' => $msg]);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') done(405, 'method');

// The form sends JSON; a plain form post works too.
$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in)) $in = $_POST;

// One line of text, no line breaks (so no headers can be injected), with a maximum length.
function field($in, $name, $max = 200) {
  $v = isset($in[$name]) ? (string) $in[$name] : '';
  return trim(mb_substr(preg_replace('/[\r\n\t]+/', ' ', $v), 0, $max));
}

if (field($in, 'botcheck') !== '') done(200, 'ok'); // a bot filled the hidden field: dropped silently

$name    = field($in, 'name');
$email   = field($in, 'email');
$lang    = field($in, 'lang', 5);
$message = isset($in['message']) ? trim(mb_substr((string) $in['message'], 0, 5000)) : '';

if ($name === '' || $message === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) done(400, 'invalid');

// Simple limit per IP.
$ip   = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '';
$file = sys_get_temp_dir() . '/gameever-form-' . md5($ip);
$now  = time();
$hits = array_filter(is_file($file) ? array_map('intval', file($file)) : [], function ($t) use ($now) { return $t > $now - 3600; });
if (count($hits) >= MAX_PER_HOUR) done(429, 'limit');
$hits[] = $now;
@file_put_contents($file, implode("\n", $hits));

$body = "Nuevo mensaje desde el formulario de gameeverstudio.com.\n\n"
      . "Nombre: $name\n"
      . "Email: $email\n"
      . "\nMensaje:\n$message\n"
      . "\n--\nIdioma de la web: " . ($lang ?: '-') . " · Página: " . (isset($_SERVER['HTTP_REFERER']) ? $_SERVER['HTTP_REFERER'] : '-') . "\n"
      . "Respondé este mail para contestarle directo a $name.\n";

$subject = 'Web · Nuevo proyecto · ' . $name;
$headers = [
  'From: Game Ever web <' . FROM . '>',
  'Reply-To: ' . $name . ' <' . $email . '>',
  'MIME-Version: 1.0',
  'Content-Type: text/plain; charset=UTF-8',
  'Content-Transfer-Encoding: 8bit',
];

$sent = mail(TO, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, implode("\r\n", $headers), '-f' . FROM);
done($sent ? 200 : 500, $sent ? 'ok' : 'mail');
