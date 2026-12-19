// Static, trusted case files. The engine parses these fragments without inserting HTML strings.
window.GAME_LEVELS = [
  {
    id: "login",
    title: "The Login Loop",
    description: "A familiar sign-in screen is hiding a few things in plain sight. Test the form, then report what you find.",
    timeLimitSeconds: 180,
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
        category: "UI",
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
        category: "Validation",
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
    timeLimitSeconds: 180,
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
        category: "Functional",
        severity: "Major",
        explanation: "Two notebooks at $24.00 total $48.00 before shipping, but the displayed total is $42.00. The summary is inconsistent with the item price and subtotal."
      },
      {
        id: "negative-quantity",
        target: "#cart-quantity",
        title: "Quantity can go below zero",
        category: "Validation",
        severity: "Major",
        explanation: "The decrement control allows the quantity to become negative. Quantity should have a lower bound (usually one, or remove the item at zero)."
      },
      {
        id: "discount",
        target: "#apply-discount",
        title: "Promo code has no effect",
        category: "Functional",
        severity: "Major",
        explanation: "A valid SAVE10 code shows as applied, but no discount is reflected in the subtotal or total."
      },
      {
        id: "remove-item",
        target: "#remove-item",
        title: "Remove action does nothing",
        category: "Functional",
        severity: "Major",
        explanation: "Selecting Remove leaves the item in the cart. The action should remove it and recalculate the order summary."
      },
      {
        id: "shipping-typo",
        target: "#shipping-label",
        title: "Typo in shipping message",
        category: "UI",
        severity: "Minor",
        explanation: "“Shiping” is missing a p. The message should read “Shipping calculated at checkout.”"
      }
    ]
  },
  {
    id: "booking",
    title: "The Booking Blunder",
    description: "A getaway is almost booked. Check dates, guest details, and the final amount before confirming.",
    timeLimitSeconds: 210,
    appHtml: `
      <div class="booking-app">
        <header class="booking-header">
          <div class="booking-brand"><span class="booking-brand-mark">S</span> STAY<span>SCOUT</span></div>
          <span class="booking-header-note" id="booking-header-note">YOUR WEEKEND GETAWY STARTS HERE</span>
        </header>
        <div class="booking-content">
          <p class="booking-eyebrow">WEEKEND GETAWAY</p>
          <h2>Make room for a little wonder.</h2>
          <p class="booking-intro">A quiet cabin, a slower morning, and a view worth waking up for.</p>
          <form id="booking-form" class="booking-form" novalidate>
            <label class="booking-field" for="booking-name">Full name
              <input id="booking-name" type="text" placeholder="Alex Morgan" autocomplete="off">
            </label>
            <label class="booking-field" for="booking-email">Email address
              <input id="booking-email" type="text" placeholder="guest@example.test" autocomplete="off">
            </label>
            <div class="booking-field-row">
              <label class="booking-field" for="booking-date">Arrival date
                <input id="booking-date" type="date">
              </label>
              <label class="booking-field" for="booking-guests">Guests
                <input id="booking-guests" type="number" value="2" min="1" max="8">
              </label>
            </div>
            <label class="booking-terms" for="booking-terms"><input id="booking-terms" type="checkbox"> I agree to the booking terms</label>
            <div class="booking-summary">
              <span>2 nights · $125 per night</span>
              <strong id="booking-price">$199.00</strong>
            </div>
            <p class="booking-date-note" id="booking-date-note">Choose your arrival date to see availability.</p>
            <button class="booking-submit" id="booking-submit" type="submit">Reserve your stay <span aria-hidden="true">→</span></button>
            <p class="booking-confirmation" id="booking-confirmation" aria-live="polite"></p>
          </form>
          <p class="booking-footnote">Demo only · No reservation will be made</p>
        </div>
      </div>`,
    bugs: [
      {
        id: "past-booking-date",
        target: "#booking-date",
        title: "Past arrival dates are allowed",
        category: "Validation",
        severity: "Major",
        explanation: "The date picker has no minimum date and accepts dates in the past. Booking should restrict arrival to valid future dates."
      },
      {
        id: "booking-price",
        target: "#booking-price",
        title: "Stay price is calculated incorrectly",
        category: "Functional",
        severity: "Major",
        explanation: "Two nights at $125 per night should total $250.00, but the summary shows $199.00."
      },
      {
        id: "booking-email",
        target: "#booking-email",
        title: "Email address is not validated",
        category: "Validation",
        severity: "Major",
        explanation: "The email field is a plain text input, so malformed addresses are accepted. Use email semantics and validate before confirming."
      },
      {
        id: "booking-terms",
        target: "#booking-terms",
        title: "Booking terms are not required",
        category: "Validation",
        severity: "Minor",
        explanation: "A reservation can be submitted without accepting the booking terms. The required agreement should be checked before proceeding."
      },
      {
        id: "booking-copy-typo",
        target: "#booking-header-note",
        title: "Typo in booking banner",
        category: "UI",
        severity: "Minor",
        explanation: "The banner says “GETAWY” instead of “GETAWAY.” The visible copy should be proofread and corrected."
      },
      {
        id: "booking-email-exposure",
        target: "#booking-confirmation",
        title: "Contact details are exposed in the confirmation",
        category: "Security",
        severity: "Major",
        explanation: "The mock confirmation repeats the entered email address in a visible status message. A real confirmation should avoid unnecessarily exposing personal contact details."
      }
    ]
  },
  {
    id: "settings",
    title: "The Settings Shuffle",
    description: "A mobile settings screen promises control over your account. Test its switches, labels, and privacy details.",
    timeLimitSeconds: 180,
    appHtml: `
      <div class="settings-app">
        <header class="settings-header">
          <button type="button" class="settings-back" aria-label="Back">‹</button>
          <div><p>ACCOUNT</p><h2>Settings</h2></div>
          <span class="settings-avatar" aria-hidden="true">B</span>
        </header>
        <div class="settings-content">
          <p class="settings-section-title">PREFERENCES</p>
          <div class="setting-row">
            <div class="setting-copy"><strong>Weekly digest</strong><p>Get a round-up of your activity every Monday morning.</p></div>
            <input id="digest-toggle" type="checkbox" class="settings-switch" data-action="setting-toggle" aria-label="Weekly digest">
          </div>
          <div class="setting-row">
            <div class="setting-copy setting-copy-truncated"><strong>Product updates and occasional news from the team</strong><p id="truncated-description">Receive updates about new features, events, and improvements to your workspace.</p></div>
            <input id="news-toggle" type="checkbox" class="settings-switch" data-action="setting-toggle" aria-label="Product updates">
          </div>
          <div class="setting-row">
            <div class="setting-copy"><strong>Quiet hours</strong><p class="low-contrast">Pause notifications while you recharge.</p></div>
            <input id="quiet-toggle" type="checkbox" class="settings-switch" data-action="setting-toggle" aria-label="Quiet hours">
          </div>
          <div class="setting-row">
            <div class="setting-copy"><strong>Personalized recommendations</strong><p>Use your activity to tailor suggestions.</p></div>
            <input id="recommendation-toggle" type="checkbox" class="settings-switch" data-action="setting-toggle">
          </div>
          <div class="backup-card">
            <p class="settings-section-title">ACCOUNT RECOVERY</p>
            <p>Backup code <code id="backup-code">DEMO-RECOVERY-4821</code></p>
          </div>
          <button class="settings-save" id="settings-save" type="button" data-action="save-settings">Save changes</button>
          <p class="settings-status" id="settings-status" aria-live="polite"></p>
          <p class="settings-footnote">Sample account · Settings are not connected to a service</p>
        </div>
      </div>`,
    bugs: [
      {
        id: "settings-persistence",
        target: "#digest-toggle",
        title: "Preference does not persist",
        category: "Functional",
        severity: "Major",
        explanation: "The weekly digest switch changes locally but resets when the case is reopened. A saved preference should persist across sessions."
      },
      {
        id: "settings-truncated",
        target: "#truncated-description",
        title: "Preference description is truncated",
        category: "UI",
        severity: "Minor",
        explanation: "The description is clipped with an ellipsis, hiding information. The setting should wrap or provide another accessible way to read the full text."
      },
      {
        id: "settings-contrast",
        target: ".low-contrast",
        title: "Quiet-hours text has low contrast",
        category: "Accessibility",
        severity: "Major",
        explanation: "The muted description is too faint against the light settings surface. Increase contrast so the text is readable."
      },
      {
        id: "settings-unlabelled",
        target: "#recommendation-toggle",
        title: "Recommendation switch has no accessible name",
        category: "Accessibility",
        severity: "Major",
        explanation: "This checkbox is not associated with a label or accessible name, so assistive technology cannot identify its purpose."
      },
      {
        id: "settings-backup-code",
        target: "#backup-code",
        title: "Recovery code is exposed in plain text",
        category: "Security",
        severity: "Critical",
        explanation: "A recovery credential is displayed openly on the settings screen. Sensitive recovery information should be protected and only revealed intentionally."
      },
      {
        id: "settings-save",
        target: "#settings-save",
        title: "Save changes does not save settings",
        category: "Functional",
        severity: "Major",
        explanation: "The button reports success but changes are discarded when the screen is reopened. The save action should persist the selected preferences."
      }
    ]
  },
  {
    id: "search",
    title: "The Search Scramble",
    description: "A search page is returning results, but are they relevant, correctly ordered, and safe to show?",
    timeLimitSeconds: 180,
    appHtml: `
      <div class="search-app">
        <header class="search-header">
          <div class="search-brand"><span>FIND</span>FOLIO</div>
          <span class="search-account">DEMO ACCOUNT</span>
        </header>
        <div class="search-content">
          <p class="search-eyebrow">DISCOVER YOUR NEXT FAVORITE</p>
          <h2>Search the collection</h2>
          <form class="search-form" id="search-form" novalidate>
            <label class="visually-hidden" for="search-query">Search listings</label>
            <input id="search-query" type="search" placeholder="Try “desk lamp”">
            <button id="search-submit" type="submit">Search</button>
          </form>
          <div class="search-toolbar">
            <span id="result-count">20 results found</span>
            <label for="sort-order">Sort by
              <select id="sort-order">
                <option value="price">Price: low to high</option>
                <option value="newest">Newest first</option>
              </select>
            </label>
          </div>
          <div class="search-results" id="results-list">
            <article class="search-result-card"><div class="search-product-art art-lamp" aria-hidden="true">✦</div><div><h3>Studio Arc Lamp</h3><p>Brushed brass · Desk lighting</p><strong>$84.00</strong></div></article>
            <article class="search-result-card"><div class="search-product-art art-book" aria-hidden="true">▤</div><div><h3>Field Journal</h3><p>Recycled paper · Stationery</p><strong>$23.00</strong></div></article>
            <article class="search-result-card"><div class="search-product-art art-cup" aria-hidden="true">◒</div><div><h3>Clay Pour-Over Set</h3><p>Handmade · Kitchen</p><strong>$51.00</strong></div></article>
            <article class="search-result-card private-result" id="private-result"><div class="search-product-art art-note" aria-hidden="true">▧</div><div><span class="private-badge">INTERNAL</span><h3>Unreleased launch notes</h3><p>Private planning document · Staff only</p><strong>Restricted</strong></div></article>
          </div>
          <div class="search-pagination">
            <span id="pagination-summary">Showing 1–10 of 20 results · Page 1 of 2</span>
            <div><button type="button" id="page-previous" data-action="page-previous" disabled>←</button><button type="button" id="page-next" data-action="page-next">Next →</button></div>
          </div>
          <p class="search-footnote">Sample catalogue · No external search service</p>
        </div>
      </div>`,
    bugs: [
      {
        id: "search-sorting",
        target: "#sort-order",
        title: "Results are not sorted by selected price",
        category: "Functional",
        severity: "Major",
        explanation: "The selected order is price low-to-high, but the visible prices are $84, $23, and $51. The results should be sorted to match the selection."
      },
      {
        id: "search-pagination",
        target: "#pagination-summary",
        title: "Pagination range is off by one",
        category: "Functional",
        severity: "Major",
        explanation: "The next page starts at result 12 instead of result 11, skipping an item. Page ranges should be contiguous with no missing results."
      },
      {
        id: "search-empty-state",
        target: "#search-submit",
        title: "No-results search has no empty state",
        category: "UI",
        severity: "Major",
        explanation: "Searching for a term with no matches leaves the old results visible. Show a clear empty-state message instead of stale results."
      },
      {
        id: "search-private-result",
        target: "#private-result",
        title: "Private planning content appears in public results",
        category: "Security",
        severity: "Critical",
        explanation: "A staff-only planning document is visible among public catalogue results. Restricted content must not be exposed to general search users."
      },
      {
        id: "search-result-count",
        target: "#result-count",
        title: "Result count does not match the visible list",
        category: "UI",
        severity: "Minor",
        explanation: "The page says 20 results were found while only four result cards are shown. The count and visible results should agree."
      }
    ]
  }
];
