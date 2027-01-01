/* Print and copy buttons on permanent pages (the share pack). External because the
   site's security policy blocks inline scripts. Nothing is stored or sent. */
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll("[data-share-print]").forEach(function (button) {
    button.addEventListener("click", function () { window.print(); });
  });
  document.querySelectorAll("[data-share-copy]").forEach(function (button) {
    button.addEventListener("click", async function () {
      const box = document.getElementById(button.dataset.shareCopy);
      const status = document.getElementById(button.dataset.shareCopy + "-status");
      status.textContent = "";
      try {
        await navigator.clipboard.writeText(box.value);
        status.textContent = status.dataset.copied;
      } catch (_) {
        status.textContent = status.dataset.failed;
        box.focus();
        box.select();
      }
    });
  });
});
