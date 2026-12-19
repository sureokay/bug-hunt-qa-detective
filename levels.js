// Static, trusted case files. The engine parses these fragments without inserting HTML strings.
window.GAME_LEVELS = [
  {
    id: "login",
    title: "The Login Loop",
    description: "A familiar sign-in screen is hiding a few things in plain sight. Test the form, then report what you find.",
    appHtml: `
      <div class="mock-login">
        <div class="mock-brand"><span class="mock-brand-icon">N</span> northstar<span class="mock-dot">.</span></div>
        <div class="mock-login-card">
          <p class="mock-kicker">WELCOME BACK</p>
          <h2>Sign in to your account</h2>
          <p class="mock-subtitle">Your work, all in one place.</p>
          <form id="login-form" novalidate>
            <div class="mock-field">
              <label for="login-email">Email address</label>
              <input id="login-email" name="email" type="email" placeholder="you@example.com" autocomplete="username" tabindex="2">
            </div>
            <div class="mock-field">
              <span class="mock-label" id="password-caption">Password</span>
              <div class="mock-password-wrap">
                <input id="login-password" name="password" type="text" placeholder="Enter your password" autocomplete="current-password" tabindex="3">
              </div>
            </div>
            <div class="mock-login-options">
              <label class="mock-checkbox"><input type="checkbox"> Remember me</label>
              <a href="#" class="mock-link" data-action="inert-link">Forgot password?</a>
            </div>
            <button class="mock-submit" id="login-submit" type="submit" tabindex="1"><span>Sing in</span><span aria-hidden="true">→</span></button>
            <div class="mock-feedback-wrap">
              <span class="mock-feedback-label">FORM RESPONSE</span>
              <p class="mock-feedback" id="login-feedback" tabindex="0" aria-live="polite"></p>
            </div>
          </form>
          <p class="mock-signup">New to Northstar? <a href="#" class="mock-link" data-action="inert-link">Create an account</a></p>
        </div>
        <p class="mock-legal">By continuing, you agree to our <a href="#" data-action="inert-link">Terms</a> and <a href="#" data-action="inert-link">Privacy Policy</a>.</p>
      </div>`,
    bugs: [
      {
        id: "password-visible",
        target: "#login-password",
        title: "Password is visible",
        category: "Security",
        severity: "Critical",
        explanation: "The password field uses a text input, so characters are exposed on screen. It should use a password input with a clearly labelled visibility control."
      },
      {
        id: "button-typo",
        target: "#login-submit",
        title: "Typo on sign-in button",
        category: "Content",
        severity: "Minor",
        explanation: "The button says “Sing in” instead of “Sign in.” A small copy error can undermine trust and make the interface feel unfinished."
      },
      {
        id: "password-label",
        target: "#password-caption",
        title: "Password has no associated label",
        category: "Accessibility",
        severity: "Major",
        explanation: "The visible password caption is a span, not a label linked to the input. Assistive technology may not announce the field's name."
      },
      {
        id: "missing-error",
        target: "#login-feedback",
        title: "No error message on failed sign-in",
        category: "Behavior",
        severity: "Major",
        explanation: "Submitting empty or invalid credentials leaves the response area blank. The user needs a clear, accessible error message."
      },
      {
        id: "tab-order",
        target: "#login-email",
        title: "Keyboard tab order is incorrect",
        category: "Accessibility",
        severity: "Major",
        explanation: "Positive tabindex values make keyboard focus jump from the button to the email field and password. Let the natural document order control focus."
      }
    ]
  },
  {
    id: "cart",
    title: "The Cart Conundrum",
    description: "A shopper is one click from checkout. Exercise the cart controls and make sure the numbers and actions add up.",
    appHtml: `
      <div class="mock-shop">
        <header class="shop-header">
          <div class="shop-brand"><span class="shop-brand-icon">m</span> market<span class="mock-dot">/</span>day</div>
          <div class="shop-nav"><span>Shop</span><span>Our story</span><span class="shop-cart">Bag <b>1</b></span></div>
        </header>
        <div class="shop-content">
          <div class="shop-breadcrumb">HOME <span>/</span> CART</div>
          <h2>Your bag <span class="shop-item-count">(1 item)</span></h2>
          <div class="cart-layout">
            <section class="cart-items" aria-label="Cart items">
              <article class="cart-product">
                <div class="product-art" aria-hidden="true"><div class="product-jar"></div><span>FIELD<br>NOTES</span></div>
                <div class="product-info">
                  <p class="product-category">DESK ESSENTIALS</p>
                  <h3>Everyday notebook</h3>
                  <p class="product-meta">Softcover · Forest green</p>
                  <p class="product-price">$24.00 <span>USD</span></p>
                  <div class="quantity-row">
                    <span>Quantity</span>
                    <div class="quantity-control">
                      <button type="button" class="quantity-button" data-action="decrement" aria-label="Decrease quantity">−</button>
                      <input id="cart-quantity" type="number" value="2" aria-label="Quantity" readonly>
                      <button type="button" class="quantity-button" data-action="increment" aria-label="Increase quantity">+</button>
                    </div>
                  </div>
                </div>
                <button class="remove-button" id="remove-item" type="button"><span aria-hidden="true">×</span> Remove</button>
              </article>
              <p class="shipping-note"><span aria-hidden="true">↗</span> Complimentary shipping on all orders</p>
              <p class="shipping-label" id="shipping-label">Shiping calculated at checkout</p>
            </section>
            <aside class="order-summary">
              <h3>Order summary</h3>
              <div class="summary-row"><span>Subtotal</span><strong id="cart-subtotal">$48.00</strong></div>
              <div class="summary-row"><span>Shipping</span><span class="summary-muted">Calculated next</span></div>
              <form class="discount-form" id="discount-form">
                <label for="discount-code">Promo code</label>
                <div class="discount-entry"><input id="discount-code" type="text" placeholder="Enter code" autocomplete="off"><button type="submit" id="apply-discount">Apply</button></div>
                <p class="discount-result" id="discount-result" aria-live="polite"></p>
              </form>
              <div class="summary-total"><span>Total <small>USD</small></span><strong id="cart-total">$42.00</strong></div>
              <button class="checkout-button" type="button" data-action="checkout">Continue to checkout <span aria-hidden="true">→</span></button>
              <p class="secure-checkout"><span aria-hidden="true">⌑</span> Secure checkout</p>
            </aside>
          </div>
          <div class="shop-reassurance"><span>↺ &nbsp; Easy returns</span><span>♡ &nbsp; Thoughtfully made</span><span>⌑ &nbsp; Secure checkout</span></div>
        </div>
      </div>`,
    bugs: [
      {
        id: "wrong-total",
        target: "#cart-total",
        title: "Cart total does not add up",
        category: "Calculation",
        severity: "Major",
        explanation: "Two notebooks at $24.00 total $48.00 before shipping, but the displayed total is $42.00. The summary is inconsistent with the item price and subtotal."
      },
      {
        id: "negative-quantity",
        target: "#cart-quantity",
        title: "Quantity can go below zero",
        category: "Behavior",
        severity: "Major",
        explanation: "The decrement control allows the quantity to become negative. Quantity should have a lower bound (usually one, or remove the item at zero)."
      },
      {
        id: "discount",
        target: "#apply-discount",
        title: "Promo code has no effect",
        category: "Behavior",
        severity: "Major",
        explanation: "A valid SAVE10 code shows as applied, but no discount is reflected in the subtotal or total."
      },
      {
        id: "remove-item",
        target: "#remove-item",
        title: "Remove action does nothing",
        category: "Behavior",
        severity: "Major",
        explanation: "Selecting Remove leaves the item in the cart. The action should remove it and recalculate the order summary."
      },
      {
        id: "shipping-typo",
        target: "#shipping-label",
        title: "Typo in shipping message",
        category: "Content",
        severity: "Minor",
        explanation: "“Shiping” is missing a p. The message should read “Shipping calculated at checkout.”"
      }
    ]
  }
];
