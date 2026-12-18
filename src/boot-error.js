window.addEventListener("error",function(e){document.body.insertAdjacentHTML("beforeend","<pre style=color:red>ERR: "+(e.message||"")+" "+(e.filename||"")+"</pre>")});
window.addEventListener("unhandledrejection",function(e){document.body.insertAdjacentHTML("beforeend","<pre style=color:red>REJ: "+e.reason+"</pre>")});
