(function () {
    const region = document.createElement('div');
    region.className = 'notification-region';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'false');
    document.body.appendChild(region);

    window.notifier = function (message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.setAttribute('role', type === 'error' ? 'alert' : 'status');

        const icon = document.createElement('i');
        icon.className = type === 'success'
            ? 'fa-solid fa-circle-check notification-icon'
            : type === 'error'
                ? 'fa-solid fa-circle-exclamation notification-icon'
                : 'fa-solid fa-circle-info notification-icon';
        icon.setAttribute('aria-hidden', 'true');

        const text = document.createElement('p');
        text.textContent = String(message || 'Une opération est terminée.');
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'notification-close';
        close.setAttribute('aria-label', 'Fermer la notification');
        close.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
        close.addEventListener('click', () => notification.remove());

        notification.append(icon, text, close);
        region.appendChild(notification);
        window.setTimeout(() => notification.remove(), 5000);
    };

    const messageFlash = sessionStorage.getItem('notification_flash');
    if (messageFlash) {
        sessionStorage.removeItem('notification_flash');
        try {
            const notification = JSON.parse(messageFlash);
            window.notifier(notification.message, notification.type || 'info');
        } catch {
            window.notifier(messageFlash);
        }
    }
})();
