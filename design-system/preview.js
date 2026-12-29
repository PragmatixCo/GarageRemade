const previewForm = document.querySelector("#preview-form");
const previewStatus = document.querySelector("#preview-status");

previewForm.addEventListener("input", () => {
  previewStatus.textContent = "";
});

previewForm.addEventListener("submit", (event) => {
  event.preventDefault();
  previewStatus.textContent = "Confirmation preview. Your sample details stayed on this page.";
});
