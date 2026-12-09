const SLACK_MESSAGE_URL = 'https://slack.com/api/chat.postMessage';

const sendSlackMessage = async (text, channelVariable) => {
    const token = process.env.SLACK_BOT_TOKEN;
    const channel = process.env[channelVariable];

    if (!token && !channel) {
        return { configured: false, sent: false };
    }

    if (!token || !channel) {
        throw new Error(`SLACK_BOT_TOKEN y ${channelVariable} deben configurarse juntos`);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let response;

    try {
        response = await fetch(SLACK_MESSAGE_URL, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json; charset=utf-8'
            },
            body: JSON.stringify({
                channel,
                text,
                mrkdwn: false,
                unfurl_links: false,
                unfurl_media: false
            }),
            signal: controller.signal
        });
    } finally {
        clearTimeout(timeout);
    }

    const result = await response.json();
    if (!response.ok || !result.ok) {
        throw new Error(`Slack rechazó la notificación: ${result.error || response.statusText}`);
    }

    return { configured: true, sent: true };
};

const notifySlackOfUpload = async ({ user, count }) => (
    sendSlackMessage(
        `El usuario ${user} ha cargado la cantidad de imágenes ${count}.`,
        'SLACK_CHANNEL_ID'
    )
);

const notifySlackOfAttendance = async ({ user, institution, accepted }) => {
    const text = accepted
        ? `✅ Presente aceptado: ${user} dio el presente en su institución asignada, ${institution}.`
        : `🚫 Presente rechazado: ${user} intentó dar el presente, pero estaba fuera del radio permitido de su institución asignada, ${institution}.`;

    return sendSlackMessage(text, 'SLACK_CHANNEL_PRESENT');
};

module.exports = { notifySlackOfUpload, notifySlackOfAttendance };
