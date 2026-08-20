<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

const SUPPORT_EMAIL = 'soportes.flow5ive@gmail.com';
const SMTP_HOST = 'smtp.gmail.com';
const SMTP_PORT = 587;
const SMTP_USER = 'no.reply.service.motor@gmail.com';
const SMTP_PASS = 'mrpb xcyj zleb ceye';
const SMTP_FROM_NAME = 'FLOW5IVE';

function respond(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readPayload(): array
{
    $raw = file_get_contents('php://input') ?: '';
    $data = json_decode($raw, true);

    if (is_array($data)) {
        return $data;
    }

    return $_POST;
}

function escapeHeaderValue(string $value): string
{
    return str_replace(["\r", "\n"], ' ', trim($value));
}

function escapeHtml(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function readSmtpResponse($socket): array
{
    $lines = [];
    while (($line = fgets($socket, 515)) !== false) {
        $lines[] = rtrim($line, "\r\n");
        if (strlen($line) < 4 || $line[3] === ' ') {
            break;
        }
    }

    if (!$lines) {
        throw new RuntimeException('No se recibió respuesta del servidor SMTP.');
    }

    $code = (int) substr($lines[0], 0, 3);
    return [$code, $lines];
}

function smtpCommand($socket, string $command, array $expectedCodes): array
{
    fwrite($socket, $command . "\r\n");
    [$code, $lines] = readSmtpResponse($socket);

    if (!in_array($code, $expectedCodes, true)) {
        throw new RuntimeException('SMTP error: ' . implode(' | ', $lines));
    }

    return [$code, $lines];
}

function base64Command($socket, string $value): void
{
    fwrite($socket, base64_encode($value) . "\r\n");
}

function smtpSendMail(array $data): void
{
    $socket = stream_socket_client(
        sprintf('tcp://%s:%d', SMTP_HOST, SMTP_PORT),
        $errno,
        $errstr,
        20,
        STREAM_CLIENT_CONNECT
    );

    if (!$socket) {
        throw new RuntimeException("No se pudo conectar con SMTP: {$errstr} ({$errno})");
    }

    stream_set_timeout($socket, 20);

    try {
        [$code] = readSmtpResponse($socket);
        if ($code !== 220) {
            throw new RuntimeException('SMTP no disponible.');
        }

        smtpCommand($socket, 'EHLO flow5ive.local', [250]);
        smtpCommand($socket, 'STARTTLS', [220]);

        if (!stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
            throw new RuntimeException('No se pudo iniciar TLS.');
        }

        smtpCommand($socket, 'EHLO flow5ive.local', [250]);
        smtpCommand($socket, 'AUTH LOGIN', [334]);
        base64Command($socket, SMTP_USER);
        [$code] = readSmtpResponse($socket);
        if ($code !== 334) {
            throw new RuntimeException('SMTP rechazó el usuario.');
        }

        base64Command($socket, SMTP_PASS);
        [$code, $lines] = readSmtpResponse($socket);
        if ($code !== 235) {
            throw new RuntimeException('SMTP rechazó la contraseña: ' . implode(' | ', $lines));
        }

        $name = escapeHeaderValue((string) ($data['name'] ?? ''));
        $email = escapeHeaderValue((string) ($data['email'] ?? ''));
        $whatsapp = escapeHeaderValue((string) ($data['whatsapp'] ?? ''));
        $detail = trim((string) ($data['detail'] ?? ''));

        $subject = 'Nueva consulta desde FLOW5IVE - ' . $name;
        $textBody = implode("\n", [
            "Nombre: {$name}",
            "Email: {$email}",
            'WhatsApp: ' . ($whatsapp !== '' ? $whatsapp : 'No informado'),
            '',
            'Detalle:',
            $detail,
        ]);

        $htmlBody = '
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111;">
              <h2 style="margin: 0 0 16px;">Nueva consulta desde FLOW5IVE</h2>
              <p><strong>Nombre:</strong> ' . escapeHtml($name) . '</p>
              <p><strong>Email:</strong> ' . escapeHtml($email) . '</p>
              <p><strong>WhatsApp:</strong> ' . escapeHtml($whatsapp !== '' ? $whatsapp : 'No informado') . '</p>
              <p><strong>Detalle:</strong></p>
              <p style="white-space: pre-wrap;">' . nl2br(escapeHtml($detail)) . '</p>
            </div>
        ';

        $boundary = '=_Flow5ive_' . bin2hex(random_bytes(8));
        $headers = [
            'From: "' . SMTP_FROM_NAME . '" <' . SMTP_USER . '>',
            'Reply-To: ' . $email,
            'To: ' . SUPPORT_EMAIL,
            'Subject: ' . $subject,
            'MIME-Version: 1.0',
            'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
        ];

        $message = implode("\r\n", [
            'This is a multi-part message in MIME format.',
            '--' . $boundary,
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: 8bit',
            '',
            $textBody,
            '--' . $boundary,
            'Content-Type: text/html; charset=UTF-8',
            'Content-Transfer-Encoding: 8bit',
            '',
            $htmlBody,
            '--' . $boundary . '--',
            '',
        ]);

        smtpCommand($socket, 'MAIL FROM:<' . SMTP_USER . '>', [250]);
        smtpCommand($socket, 'RCPT TO:<' . SUPPORT_EMAIL . '>', [250, 251]);
        smtpCommand($socket, 'DATA', [354]);
        fwrite($socket, implode("\r\n", $headers) . "\r\n\r\n" . $message . "\r\n.\r\n");
        [$code, $lines] = readSmtpResponse($socket);
        if ($code !== 250) {
            throw new RuntimeException('El servidor SMTP no aceptó el mensaje: ' . implode(' | ', $lines));
        }

        smtpCommand($socket, 'QUIT', [221]);
        fclose($socket);

        respond(200, ['ok' => true]);
    } catch (Throwable $error) {
        fclose($socket);
        respond(500, ['ok' => false, 'message' => 'No se pudo enviar la consulta.']);
    }
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'POST') {
    respond(405, ['ok' => false, 'message' => 'Método no permitido.']);
}

$payload = readPayload();
$name = trim((string) ($payload['name'] ?? ''));
$email = trim((string) ($payload['email'] ?? ''));
$detail = trim((string) ($payload['detail'] ?? ''));

if ($name === '' || $email === '' || $detail === '') {
    respond(400, ['ok' => false, 'message' => 'Faltan campos obligatorios.']);
}

smtpSendMail($payload);
