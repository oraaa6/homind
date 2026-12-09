<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class HouseholdInvitationNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly string $householdName,
        private readonly string $inviterName,
        private readonly string $url,
    ) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Zaproszenie do domu w Homind')
            ->greeting('Zaproszenie do domu')
            ->line($this->inviterName.' zaprasza Cię do domu „'.$this->householdName.'” w Homind.')
            ->action('Zobacz zaproszenie', $this->url)
            ->line('Zaproszenie jest ważne przez 7 dni.');
    }
}
