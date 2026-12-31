const vista = new URLSearchParams(location.search).get("vista");
if (vista === "celular") document.body.classList.add("vista-celular");
