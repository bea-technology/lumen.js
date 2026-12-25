// Roxyon Base: rx.js keeps a signed-in user's session (device-bound, renewed by itself)
// and signs in by email code. Put your publishable key (rxpk_...) in config.json.
// Never keep a token or user in sessionStorage/localStorage, and never call the Base API yourself.
var rx = new RX({
    publishableKey: "rxpk_...",
    onSignedOut: function () {
        // the server ended the session (expired or revoked): send the visitor to sign in
        window.location.href = "/login";
    }
});

Reactor({
    "App": "[app]",
    "defaultView": "home",
    "authView": "login",
    "init": function(){
        
    },
    "tick": function(){
        
    },
    "auth": function(){
        
        // the session belongs to rx.js — ask it, never a stored token
        return rx.isLoggedIn();
    }
});