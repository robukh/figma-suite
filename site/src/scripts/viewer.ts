const dialog = document.querySelector<HTMLDialogElement>("#viewer")!;
const image = dialog.querySelector("img")!;
const title = dialog.querySelector("#viewer-name")!;
const zoom = dialog.querySelector<HTMLButtonElement>("[data-zoom]")!;
const stage = dialog.querySelector<HTMLElement>("[data-stage]")!;
let group: HTMLAnchorElement[] = [];
let index = 0;

function setFull(full: boolean) {
  zoom.toggleAttribute("data-full", full);
  zoom.setAttribute("aria-label", full ? "Fit to window" : "Show full size");
}

function show(i: number) {
  index = (i + group.length) % group.length;
  const link = group[index];
  // Fade each image in once it is ready, instead of showing it half loaded.
  image.toggleAttribute("data-loading", true);
  image.src = link.href;
  image.alt = title.textContent = link.dataset.name!;
  image.width = Number(link.dataset.width);
  image.height = Number(link.dataset.height);
  image.style.setProperty("--natural", `${link.dataset.width}px`);
  setFull(false);
  stage.scrollTo(0, 0);
}

document.addEventListener("click", (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>("a[data-shot]");
  if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  group = [...document.querySelectorAll<HTMLAnchorElement>(`a[data-shot="${link.dataset.shot}"]`)].filter((a) => a.offsetParent !== null);
  show(group.indexOf(link));
  // The viewer covers the scrollbar too, so keep the page from shifting when it goes away.
  const root = document.documentElement;
  root.style.setProperty("--scrollbar", `${window.innerWidth - root.clientWidth}px`);
  dialog.showModal();
  zoom.focus({ preventScroll: true });
});

zoom.addEventListener("click", (event) => {
  const full = !zoom.hasAttribute("data-full");
  // Keep the point that was clicked in view when the image grows.
  const box = image.getBoundingClientRect();
  const x = event.detail ? (event.clientX - box.left) / box.width : 0;
  const y = event.detail ? (event.clientY - box.top) / box.height : 0;
  setFull(full);
  stage.scrollTo(full ? x * image.offsetWidth - stage.clientWidth / 2 : 0, full ? y * image.offsetHeight - stage.clientHeight / 2 : 0);
});

dialog.querySelector("[data-close]")!.addEventListener("click", () => dialog.close());
stage.addEventListener("click", (event) => {
  if (event.target === stage) dialog.close();
});
image.addEventListener("load", () => image.toggleAttribute("data-loading", false));
// The browser closes a dialog on Escape by itself, but only while the focus is inside it.
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && dialog.open) dialog.close();
});
dialog.addEventListener("keydown", (event) => {
  if (zoom.hasAttribute("data-full")) return; // the arrows scroll the image
  if (event.key === "ArrowLeft") show(index - 1);
  else if (event.key === "ArrowRight") show(index + 1);
  else return;
  event.preventDefault();
});
dialog.addEventListener("close", () => {
  group[index]?.focus();
});

export {};
