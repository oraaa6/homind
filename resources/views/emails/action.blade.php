<!doctype html>
<html lang="pl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }}</title>
</head>
<body style="margin:0;padding:0;background:#fbf9f6;color:#1b1c1a;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf9f6;">
        <tr>
            <td align="center" style="padding:32px 16px 48px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
                    <tr>
                        <td style="padding:0 8px 24px;color:#34483c;font-size:30px;font-weight:700;letter-spacing:-1px;">Homind</td>
                    </tr>
                    <tr>
                        <td style="border:1px solid #d2d5ce;border-radius:20px;background:#ffffff;padding:36px 32px;">
                            <p style="margin:0 0 16px;color:#4a5d4e;font-size:12px;font-weight:700;letter-spacing:2px;">{{ $eyebrow }}</p>
                            <h1 style="margin:0 0 20px;color:#1b1c1a;font-size:28px;line-height:1.2;">{{ $title }}</h1>
                            <p style="margin:0 0 28px;color:#434843;font-size:16px;line-height:1.6;">{{ $intro }}</p>
                            <table role="presentation" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="border-radius:8px;background:#4a5d4e;">
                                        <a href="{{ $actionUrl }}" style="display:inline-block;padding:15px 24px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">{{ $actionLabel }}</a>
                                    </td>
                                </tr>
                            </table>
                            <p style="margin:28px 0 0;border-top:1px solid #e8e9e3;padding-top:20px;color:#777775;font-size:14px;line-height:1.5;">{{ $note }}</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:22px 8px 0;color:#777775;font-size:12px;line-height:1.5;">Homind · Zewnętrzna pamięć Twojego domu.</td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
