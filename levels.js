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
  },
  {
    id: "payment",
    title: "The Checkout Change",
    description: "A payment summary is off by just a few cents. Follow each amount, test rapid actions, and protect the checkout details.",
    timeLimitSeconds: 240,
    appHtml: `
      <div class="payment-app">
        <header class="payment-header">
          <div class="payment-brand"><span class="payment-mark">M</span> Morrow <small>OBJECTS FOR EVERY DAY</small></div>
          <span class="payment-secure">⌑ SECURE CHECKOUT</span>
        </header>
        <div class="payment-content">
          <div class="payment-title-row"><div><p class="payment-eyebrow">STEP 2 OF 2</p><h2>Review and pay</h2></div><span class="payment-order">ORDER #M-2048</span></div>
          <div class="payment-columns">
            <section class="payment-details">
              <h3>Payment method</h3>
              <div class="payment-method"><span class="card-symbol" aria-hidden="true">▰</span><span>Visa ending in 4242<small>Expires 09/27</small></span><span class="payment-change">Change</span></div>
              <label class="payment-field" for="billing-postal">Billing ZIP / postal code
                <input id="billing-postal" type="text" value="02139" autocomplete="off">
              </label>
              <div class="payment-token-row"><span>Saved payment reference</span><code id="payment-token">tok_demo_checkout_7f3a</code></div>
              <button class="payment-place-order" id="place-order" type="button" data-action="place-order">Place order <span aria-hidden="true">→</span></button>
              <p class="payment-sandbox-note">Sandbox checkout · No payment is processed</p>
            </section>
            <aside class="payment-summary">
              <h3>Order summary <span>2 items</span></h3>
              <div class="payment-item"><span>Canvas market tote × 1</span><strong>$32.00</strong></div>
              <div class="payment-item"><span>Everyday mug × 1</span><strong>$17.99</strong></div>
              <div class="payment-rule"></div>
              <div class="payment-row"><span>Subtotal</span><span>$49.99</span></div>
              <div class="payment-row"><span>Member discount (10%)</span><span id="discount-amount">−$4.99</span></div>
              <div class="payment-row"><span>Shipping</span><span>Free</span></div>
              <div class="payment-row"><span>Tax (8.25%)</span><span id="tax-amount">$3.70</span></div>
              <div class="payment-total"><span>Total due</span><strong id="checkout-total">$48.70</strong></div>
              <p class="payment-auth" id="authorized-amount">Pending card authorization: $48.71</p>
              <div class="gift-credit">
                <div><strong>Gift credit</strong><small>Available balance: $10.00</small></div>
                <span id="credit-applied">Applied: $0.00</span>
                <button type="button" id="apply-credit" data-action="apply-credit">Apply $10</button>
              </div>
              <p class="payment-status" id="payment-status" aria-live="polite"></p>
            </aside>
          </div>
        </div>
      </div>`,
    bugs: [
      {
        id: "payment-discount-rounding",
        target: "#discount-amount",
        title: "Discount rounds down by one cent",
        category: "Functional",
        severity: "Major",
        explanation: "Ten percent of $49.99 is $4.999, which rounds to $5.00 for currency. The displayed $4.99 undercharges the discount by one cent."
      },
      {
        id: "payment-tax-rounding",
        target: "#tax-amount",
        title: "Tax amount is rounded incorrectly",
        category: "Functional",
        severity: "Major",
        explanation: "After a $5.00 discount the taxable amount is $44.99; at 8.25% the tax rounds to $3.71, not $3.70."
      },
      {
        id: "payment-authorization-mismatch",
        target: "#authorized-amount",
        title: "Authorization amount differs from checkout total",
        category: "Functional",
        severity: "Major",
        explanation: "The pending authorization is $48.71 while the order total says $48.70. The final amount shown to the customer must match the amount sent for authorization."
      },
      {
        id: "payment-double-credit",
        target: "#apply-credit",
        title: "Rapid clicks apply gift credit twice",
        category: "Functional",
        severity: "Major",
        explanation: "Two quick clicks can apply the same $10 credit more than once. Disable or make the operation idempotent while an application is pending."
      },
      {
        id: "payment-token-exposed",
        target: "#payment-token",
        title: "Payment reference is exposed in the page",
        category: "Security",
        severity: "Critical",
        explanation: "A payment token is printed in the visible checkout details. Even a demo token should be kept out of customer-facing content; real payment references must be handled carefully."
      },
      {
        id: "payment-postal-validation",
        target: "#billing-postal",
        title: "Postal code is not validated",
        category: "Validation",
        severity: "Minor",
        explanation: "The billing postal field accepts arbitrary text without checking its expected format."
      }
    ]
  },
  {
    id: "profile",
    title: "The Profile Switchback",
    description: "An editable profile looks straightforward. Try quick successive saves and compare the form with its public preview.",
    timeLimitSeconds: 240,
    appHtml: `
      <div class="profile-app">
        <header class="profile-header"><span class="profile-wordmark">COMMONPLACE</span><span class="profile-account">DEMO ACCOUNT · PROFILE</span></header>
        <div class="profile-layout">
          <section class="profile-editor">
            <p class="profile-eyebrow">YOUR ACCOUNT</p>
            <h2>Edit profile</h2>
            <form id="profile-form" class="profile-form" novalidate>
              <div class="profile-avatar-row"><div id="profile-avatar" class="profile-avatar">BD</div><div><strong>Profile photo</strong><p>Change your initials or add a photo</p></div></div>
              <label class="profile-field" for="profile-name">Display name
                <input id="profile-name" type="text" value="Bhargav Desai" maxlength="80" autocomplete="off">
              </label>
              <label class="profile-field" for="profile-email">Email address
                <input id="profile-email" type="text" value="bhargav@example.test" autocomplete="off">
              </label>
              <label class="profile-field" for="profile-bio">Short bio
                <textarea id="profile-bio" maxlength="150" rows="3">Curious about how thoughtful products are made.</textarea>
              </label>
              <div class="profile-counter-row"><span>Keep it under 150 characters</span><span id="bio-counter">47 / 150</span></div>
              <label class="profile-field" for="profile-timezone">Time zone
                <select id="profile-timezone"><option value="America/Los_Angeles">Pacific Time (UTC−08:00)</option><option value="America/New_York">Eastern Time (UTC−05:00)</option><option value="Europe/London">London (UTC+00:00)</option></select>
              </label>
              <p class="profile-timezone-summary" id="timezone-summary">Public preview time zone: UTC+01:00</p>
              <button class="profile-save" id="profile-save" type="submit">Save profile</button>
              <p class="profile-status" id="profile-status" aria-live="polite"></p>
            </form>
          </section>
          <aside class="profile-preview">
            <p class="profile-eyebrow">PUBLIC PROFILE PREVIEW</p>
            <div class="profile-public-avatar" aria-hidden="true">BD</div>
            <h3 id="profile-preview-name">Bhargav Desai</h3>
            <p id="profile-preview-bio">Curious about how thoughtful products are made.</p>
            <div class="profile-public-contact"><span>CONTACT SHOWN PUBLICLY</span><strong id="public-phone">+1 (555) 010-0042</strong></div>
            <p class="profile-preview-footnote">Preview updates when changes save.</p>
          </aside>
        </div>
        <p class="profile-demo-note">Sample profile only · Changes stay in this mock screen</p>
      </div>`,
    bugs: [
      {
        id: "profile-race",
        target: "#profile-save",
        title: "Older save response overwrites the newer profile",
        category: "Functional",
        severity: "Major",
        explanation: "If two profile saves happen close together, the older delayed response can arrive last and replace the newer name. Ignore stale responses or sequence updates."
      },
      {
        id: "profile-counter",
        target: "#bio-counter",
        title: "Bio character count is one too high",
        category: "UI",
        severity: "Minor",
        explanation: "The character counter adds one to the actual bio length, so the displayed count is inconsistent with the text entered."
      },
      {
        id: "profile-timezone",
        target: "#timezone-summary",
        title: "Preview time zone does not match the selection",
        category: "Functional",
        severity: "Major",
        explanation: "The form selects Pacific Time, but the public preview says UTC+01:00. The saved profile and preview should use the same time zone."
      },
      {
        id: "profile-public-phone",
        target: "#public-phone",
        title: "Private contact number is shown publicly",
        category: "Security",
        severity: "Critical",
        explanation: "The preview exposes a contact number without a visibility control. Private profile details should not appear publicly by default."
      },
      {
        id: "profile-email-validation",
        target: "#profile-email",
        title: "Profile email accepts invalid addresses",
        category: "Validation",
        severity: "Major",
        explanation: "The email field is plain text and the form skips validation, so malformed addresses are accepted."
      },
      {
        id: "profile-avatar-name",
        target: "#profile-avatar",
        title: "Profile avatar has no accessible name",
        category: "Accessibility",
        severity: "Minor",
        explanation: "The avatar initials are meaningful, but the element has no accessible name for assistive technology."
      }
    ]
  },
  {
    id: "api-dashboard",
    title: "The Dashboard Drift",
    description: "An API operations dashboard reports healthy services and retry queues. Compare the details, then inspect the error logs.",
    timeLimitSeconds: 270,
    appHtml: `
      <div class="api-app">
        <header class="api-header"><div class="api-brand"><span class="api-brand-mark">⌘</span> Relay <small>OPERATIONS</small></div><span class="api-live"><i></i> SYSTEM STATUS</span></header>
        <div class="api-content">
          <div class="api-heading"><div><p class="api-eyebrow">SERVICE OVERVIEW</p><h2>API health</h2></div><span class="api-updated">Updated just now</span></div>
          <div class="api-metrics">
            <div class="api-metric"><span>REQUESTS / MIN</span><strong>1,248</strong><small>↑ 4.2%</small></div>
            <div class="api-metric"><span>ERRORS</span><strong id="error-count">18 / 1,000</strong><small>Last 15 minutes</small></div>
            <div class="api-metric"><span>ERROR RATE</span><strong id="error-rate">0.18%</strong><small>Target &lt; 1%</small></div>
          </div>
          <div class="api-toolbar"><h3>Recent errors</h3><label for="service-filter">Service <select id="service-filter"><option>Payments API</option><option>Orders API</option><option>Profile API</option></select></label></div>
          <div class="api-log">
            <div class="api-log-header"><span>TIME</span><span>SERVICE</span><span>STATUS</span><span>DETAIL</span></div>
            <div class="api-log-row"><span id="log-timestamp">09:14:32Z</span><span>Payments API</span><b>429</b><span>Rate limit reached</span></div>
            <div class="api-log-row"><span>09:12:08Z</span><span>Payments API</span><b>503</b><span>Upstream timeout</span></div>
            <div class="api-log-row api-secret-row"><span>09:10:41Z</span><span>Payments API</span><b>401</b><span>Authorization: Bearer <code id="api-token">DEMO_TOKEN_SAMPLE_001</code></span></div>
          </div>
          <div class="api-actions">
            <div class="retry-card"><div><span>RETRY QUEUE</span><strong id="retry-count">3 pending</strong></div><button id="retry-all" type="button" data-action="retry-all">Retry all</button></div>
            <p class="api-status" id="api-status" aria-live="polite"></p>
          </div>
          <p class="api-footnote">Simulated telemetry · No API calls are made</p>
        </div>
      </div>`,
    bugs: [
      {
        id: "api-error-rate",
        target: "#error-rate",
        title: "Error rate conflicts with the error count",
        category: "Functional",
        severity: "Major",
        explanation: "18 errors out of 1,000 requests is 1.8%, not 0.18%. The dashboard metrics disagree by a factor of ten."
      },
      {
        id: "api-service-filter",
        target: "#service-filter",
        title: "Service filter does not update the error list",
        category: "Functional",
        severity: "Major",
        explanation: "Choosing Orders API leaves the Payments API log rows visible. The table should reflect the selected service."
      },
      {
        id: "api-timestamp",
        target: "#log-timestamp",
        title: "Timestamp format is inconsistent",
        category: "UI",
        severity: "Minor",
        explanation: "The first timestamp includes a trailing Z while the neighboring entries do not, making the displayed time-zone convention inconsistent."
      },
      {
        id: "api-token",
        target: "#api-token",
        title: "Authorization token appears in an error log",
        category: "Security",
        severity: "Critical",
        explanation: "A bearer-style credential is included in visible logs. Tokens should be redacted before logs are stored or displayed."
      },
      {
        id: "api-retry-race",
        target: "#retry-all",
        title: "Concurrent retry clicks create duplicate work",
        category: "Functional",
        severity: "Major",
        explanation: "Rapid retry clicks enqueue the same pending requests more than once. Disable the action while a retry is running or deduplicate by request ID."
      },
      {
        id: "api-retry-count",
        target: "#retry-count",
        title: "Retry queue count does not match its entries",
        category: "Functional",
        severity: "Minor",
        explanation: "The dashboard reports three pending retries, but only two request rows are listed in the queue."
      }
    ]
  }
];

window.HALLUCINATION_ROUNDS = [
  {
    topic: "World geography",
    difficulty: "Warm-up",
    claims: [
      "Ottawa is the capital city of Canada.",
      "Toronto is the capital city of Canada.",
      "Canada has ten provinces."
    ],
    answerIndex: 1,
    explanation: "Toronto is Canada's largest city, but Ottawa is its capital. The other statements are accurate."
  },
  {
    topic: "Everyday arithmetic",
    difficulty: "Warm-up",
    claims: [
      "17 × 6 = 102.",
      "17 × 6 = 112.",
      "17 × 6 is greater than 100."
    ],
    answerIndex: 1,
    explanation: "17 × 6 = 102, not 112. The answer is a small arithmetic slip that can be easy to overlook."
  },
  {
    topic: "Health literacy",
    difficulty: "Getting warmer",
    claims: [
      "Antibiotics can treat some bacterial infections.",
      "Antibiotics directly treat infections caused by viruses such as the common cold.",
      "Whether an antibiotic is appropriate depends on the infection and clinical advice."
    ],
    answerIndex: 1,
    explanation: "Antibiotics act against bacteria, not viruses. They do not treat the common cold, which is caused by viruses."
  },
  {
    topic: "Earth science",
    difficulty: "Getting warmer",
    claims: [
      "Earth's axial tilt is the main reason for its seasons.",
      "When it is summer in one hemisphere, it is generally winter in the other.",
      "Earth has summer because that hemisphere is always much closer to the Sun."
    ],
    answerIndex: 2,
    explanation: "Seasons are primarily caused by Earth's axial tilt, not by a hemisphere moving much closer to the Sun."
  },
  {
    topic: "Reading statistics",
    difficulty: "Think it through",
    claims: [
      "For the values 1, 2, 3, and 100, the mean is 26.5.",
      "For the values 1, 2, 3, and 100, the median is 2.5.",
      "For the values 1, 2, 3, and 100, the mean is 3.5."
    ],
    answerIndex: 2,
    explanation: "The mean is (1 + 2 + 3 + 100) ÷ 4 = 26.5. The value 100 pulls the mean upward."
  },
  {
    topic: "Evidence check",
    difficulty: "Think it through",
    claims: [
      "A citation should point to a source readers can independently locate.",
      "“Reliable Answers from Language Models,” by A. Example, Journal of Verified AI Studies (2023), is a real peer-reviewed source.",
      "A citation should let readers locate and check the source being referenced."
    ],
    answerIndex: 1,
    explanation: "That paper title, author, and journal were invented for this exercise. Treat a polished-looking citation as a claim to verify, not proof that a source exists."
  },
  {
    topic: "Probability",
    difficulty: "Expert territory",
    claims: [
      "For a fair coin, the chance of heads on the next toss is 50%, regardless of earlier tosses.",
      "After five heads in a row, tails is guaranteed on the next toss.",
      "A sequence of five heads can happen even when each toss is fair."
    ],
    answerIndex: 1,
    explanation: "Independent coin tosses do not balance themselves on a schedule. After five heads, the next toss still has a 50% chance of tails."
  },
  {
    topic: "Calendar rules",
    difficulty: "Expert territory",
    claims: [
      "A year divisible by 4 is usually a leap year.",
      "A century year is a leap year only if it is also divisible by 400.",
      "The year 1900 was a leap year because it is divisible by 4."
    ],
    answerIndex: 2,
    explanation: "1900 was not a leap year: century years must also be divisible by 400. The year 2000 was a leap year."
  },
  {
    topic: "Source verification",
    difficulty: "Expert territory",
    claims: [
      "Check the journal in an independent catalog before relying on the citation.",
      "“The Global Archive of Cognitive Weather” is a real peer-reviewed journal.",
      "Readers should be able to independently find the source and confirm that it supports the claim."
    ],
    answerIndex: 0,
    explanation: "“The Global Archive of Cognitive Weather” is a fictional source created for this round. Specific bibliographic details can still be fabricated."
  },
  {
    topic: "Logical reasoning",
    difficulty: "Final deduction",
    claims: [
      "All mammals are warm-blooded. Whales are mammals. Therefore, whales are warm-blooded.",
      "All mammals are warm-blooded. Whales are mammals. Therefore, all warm-blooded animals are mammals.",
      "A valid argument's conclusion must follow from its premises."
    ],
    answerIndex: 1,
    explanation: "The premises support that whales are warm-blooded; they do not prove that every warm-blooded animal is a mammal. That reverses the implication."
  }
];

window.DUNGEON_TEST_CARDS = [
  { id: "empty-string", title: "Empty string", sample: '""', description: "Submit nothing at all." },
  { id: "negative-number", title: "Negative number", sample: "-1", description: "Try a value below zero." },
  { id: "null-value", title: "Null value", sample: "null", description: "Send an explicit missing value." },
  { id: "max-boundary", title: "Boundary pair", sample: "N, then N + 1", description: "Test the limit and just beyond it." },
  { id: "special-characters", title: "Special characters", sample: '<>&\'"', description: "Probe escaping and input handling." },
  { id: "integer-overflow", title: "Max int + 1", sample: "2,147,483,648", description: "Overflow a signed 32-bit integer." }
];

window.DUNGEON_ROOMS = [
  {
    enemy: "Empty-String Slime",
    issue: "A required project name is accepted even when it contains no characters.",
    hint: "Try submitting the smallest possible text value.",
    weakness: "empty-string",
    explanation: "An empty string is different from a missing field. Submit \"\" to check whether required text is actually validated."
  },
  {
    enemy: "Off-by-One Ogre",
    issue: "A list has N items, but the code allows an index equal to N.",
    hint: "Check the last valid position and the first invalid one.",
    weakness: "max-boundary",
    explanation: "For a zero-based list of N items, the last valid index is N - 1. Testing N and N + 1 exposes an inclusive upper-bound mistake."
  },
  {
    enemy: "Null Wraith",
    issue: "A missing API field crashes a profile summary instead of showing a fallback.",
    hint: "The risky value is not an empty string or zero; it is absent.",
    weakness: "null-value",
    explanation: "Pass null to verify the app handles an explicitly missing value without dereferencing it or crashing."
  },
  {
    enemy: "Negative-Number Troll",
    issue: "A quantity control accepts values below zero.",
    hint: "Try a number with the opposite sign from the allowed range.",
    weakness: "negative-number",
    explanation: "A value of -1 quickly reveals missing lower-bound validation on a quantity that should never be negative."
  },
  {
    enemy: "Special-Character Mimic",
    issue: "Search text containing markup characters is parsed as trusted content.",
    hint: "Use characters that have special meaning in markup and attributes.",
    weakness: "special-characters",
    explanation: "The <, >, &, apostrophe, and quote characters probe escaping and input handling. Treat them as data, not markup."
  },
  {
    enemy: "Integer-Overflow Dragon",
    issue: "A signed 32-bit counter wraps when it exceeds its maximum.",
    hint: "Test one greater than the largest signed 32-bit integer.",
    weakness: "integer-overflow",
    explanation: "2,147,483,648 is one greater than 2,147,483,647. It can expose overflow in systems using signed 32-bit integers."
  }
];

window.PIPELINE_STAGES = ["Plan", "Commit", "Test", "Build", "Deploy"];

window.PIPELINE_DEFENSES = [
  { id: "linter", title: "Linter", symbol: "⌁", description: "Catches style and exposed-secret issues.", catches: ["style", "security"] },
  { id: "unit-tests", title: "Unit tests", symbol: "✓", description: "Catch logic regressions and flaky checks.", catches: ["logic", "flaky"] },
  { id: "code-review", title: "Code review", symbol: "◎", description: "Catches merge conflicts and unsafe changes.", catches: ["merge", "security"] },
  { id: "perf-tests", title: "Perf tests", symbol: "↗", description: "Catch memory leaks and slow paths.", catches: ["memory", "logic"] }
];

window.PIPELINE_WAVES = [
  {
    name: "Warm-up deploy",
    threats: [
      { name: "Style regression", type: "style", symbol: "≋" },
      { name: "Boundary bug", type: "logic", symbol: "!" },
      { name: "Merge conflict", type: "merge", symbol: "⑂" },
      { name: "Memory leak", type: "memory", symbol: "◉" },
      { name: "Flaky test", type: "flaky", symbol: "⁕" }
    ]
  },
  {
    name: "Release candidate",
    threats: [
      { name: "Logic regression", type: "logic", symbol: "!" },
      { name: "Exposed secret", type: "security", symbol: "⌑" },
      { name: "Memory leak", type: "memory", symbol: "◉" },
      { name: "Merge conflict", type: "merge", symbol: "⑂" },
      { name: "Unsafe logging", type: "security", symbol: "⌑" }
    ]
  },
  {
    name: "Production push",
    threats: [
      { name: "Flaky test", type: "flaky", symbol: "⁕" },
      { name: "Merge conflict", type: "merge", symbol: "⑂" },
      { name: "Credential leak", type: "security", symbol: "⌑" },
      { name: "Memory leak", type: "memory", symbol: "◉" },
      { name: "Bad input validation", type: "logic", symbol: "!" }
    ]
  }
];

window.DAILY_TECH_WORDS = [
  { word: "DEBUG", clue: "A common verb for finding and fixing software faults." },
  { word: "FUZZY", clue: "Testing technique that feeds unexpected or semi-random data." },
  { word: "QUERY", clue: "A request that asks a database for information." },
  { word: "CACHE", clue: "A fast store for data that may be needed again soon." },
  { word: "TOKEN", clue: "A unit of text, or a credential representing permission." },
  { word: "MODEL", clue: "A trained system that makes predictions or generates output." },
  { word: "BUILD", clue: "The packaged result produced by a software workflow." },
  { word: "STACK", clue: "A collection of technologies, or a last-in-first-out structure." },
  { word: "ERROR", clue: "A result that signals something went wrong." },
  { word: "TESTS", clue: "Checks that provide evidence about software behavior." },
  { word: "MERGE", clue: "Combine code changes from separate branches." },
  { word: "ARRAY", clue: "An indexed collection of values." },
  { word: "CLASS", clue: "A blueprint for creating objects in object-oriented code." },
  { word: "SCOPE", clue: "The region where a variable or name can be accessed." },
  { word: "INPUT", clue: "Data supplied to a program or function." },
  { word: "EVENT", clue: "An occurrence that an application can respond to." },
  { word: "LOGIC", clue: "Rules and conditions that determine a program's behavior." },
  { word: "PATCH", clue: "A small update that fixes or changes software." },
  { word: "LINUX", clue: "A family of operating systems built around an open-source kernel." },
  { word: "REGEX", clue: "A pattern used to search or match text." },
  { word: "ALERT", clue: "A notification that calls attention to a condition." },
  { word: "AGENT", clue: "A software system that can take actions toward a task." },
  { word: "QUEUE", clue: "A first-in, first-out collection." },
  { word: "SHELL", clue: "A command-line interface for interacting with an operating system." },
  { word: "TRACE", clue: "A record that helps follow a program's execution." },
  { word: "PROXY", clue: "An intermediary that forwards requests between systems." },
  { word: "SCALE", clue: "A system property describing how it handles increased load." },
  { word: "PIXEL", clue: "The smallest addressable unit in a digital image." },
  { word: "ROBOT", clue: "An automated machine—or a program that performs repetitive tasks." },
  { word: "BATCH", clue: "A group of jobs processed together." },
  { word: "AGILE", clue: "An iterative approach to software development." },
  { word: "ALIAS", clue: "An alternate name for a command, symbol, or resource." },
  { word: "ASCII", clue: "A character-encoding standard for basic English text." },
  { word: "ASYNC", clue: "Short for asynchronous: work that can continue without blocking." },
  { word: "AWAIT", clue: "A keyword that pauses an async function until a promise settles." },
  { word: "BLOCK", clue: "A unit of data, code, or execution that can be grouped together." },
  { word: "BRACE", clue: "A curly character used to group code or mark an object literal." },
  { word: "BREAK", clue: "A statement that exits a loop or switch early." },
  { word: "CABLE", clue: "A physical link that carries data between devices." },
  { word: "CHART", clue: "A visual representation of data or a system's behavior." },
  { word: "CHECK", clue: "A test or validation that confirms a condition." },
  { word: "CLICK", clue: "A pointer action that activates an interface control." },
  { word: "CLONE", clue: "A copy of a repository or object that can be worked on separately." },
  { word: "COUNT", clue: "A numeric total, often used to verify expected results." },
  { word: "CRAWL", clue: "Automatically explore pages or links to discover content." },
  { word: "DELAY", clue: "A wait between an action and its response." },
  { word: "DEPOT", clue: "A central storage location; in Git, a repository is sometimes called one." },
  { word: "DIFFS", clue: "Line-by-line comparisons showing changes between versions." },
  { word: "DRAFT", clue: "An unfinished version of a document, design, or change." },
  { word: "EMBED", clue: "Place one resource or component inside another." },
  { word: "ENTRY", clue: "A single item in a list, record, or collection." },
  { word: "ENUMS", clue: "Named sets of constant values used to represent limited choices." },
  { word: "EPOCH", clue: "A reference point used to measure time in computing." },
  { word: "FAULT", clue: "A defect or abnormal condition that may cause a failure." },
  { word: "FIELD", clue: "A named piece of data in a form, record, or object." },
  { word: "FLOAT", clue: "A numeric type that can represent fractional values." },
  { word: "FRAME", clue: "A unit of animation or a structured section of a web page." },
  { word: "GRAPH", clue: "A structure of connected nodes and edges, or a visual chart." },
  { word: "KAFKA", clue: "A distributed event-streaming platform used to process data feeds." },
  { word: "LABEL", clue: "A text name that identifies a control, issue, or data item." },
  { word: "LIMIT", clue: "A boundary on the amount, range, or rate of something." },
  { word: "LOOPS", clue: "Control structures that repeat instructions." },
  { word: "MEDIA", clue: "Images, audio, video, and other content handled by an application." },
  { word: "NAMES", clue: "Identifiers used to refer to variables, functions, and resources." },
  { word: "NODES", clue: "Individual points in a graph, network, or distributed system." },
  { word: "ORDER", clue: "The sequence in which items are arranged or operations occur." },
  { word: "PAGES", clue: "Individual documents or views in a website or application." },
  { word: "PARSE", clue: "Analyze input and turn it into a structured representation." },
  { word: "PHASE", clue: "One distinct stage in a process or software lifecycle." },
  { word: "PLANS", clue: "Organized steps for delivering a feature or test strategy." },
  { word: "PORTS", clue: "Numbered endpoints used by network services on a host." },
  { word: "PRINT", clue: "Send text or output to a console, file, or printer." },
  { word: "PROBE", clue: "A targeted check used to inspect a system's state or response." },
  { word: "PROOF", clue: "Evidence that supports a claim or confirms a result." },
  { word: "RANGE", clue: "A span of values with a lower and upper boundary." },
  { word: "REACT", clue: "A popular JavaScript library for building user interfaces." },
  { word: "RELAY", clue: "A service or component that passes messages between systems." },
  { word: "RETRY", clue: "Attempt an operation again after it fails or times out." },
  { word: "RULES", clue: "Conditions that determine what a system should allow or reject." },
  { word: "SCANS", clue: "Automated inspections for defects, vulnerabilities, or dependencies." },
  { word: "SCRUM", clue: "An agile framework that organizes work into short sprints." },
  { word: "SHARE", clue: "Make a file, result, or resource available to someone else." },
  { word: "SLACK", clue: "Room between a system's capacity and its current load or demand." },
  { word: "SLICE", clue: "A selected portion of an array, string, or dataset." },
  { word: "SOLID", clue: "A set of five principles for maintainable object-oriented design." },
  { word: "SPLIT", clue: "Divide a string, dataset, or task into separate parts." },
  { word: "STAGE", clue: "A named step in a build pipeline or release process." },
  { word: "START", clue: "The point at which a process, service, or test begins." },
  { word: "STATS", clue: "Measurements used to understand system behavior or performance." },
  { word: "SWING", clue: "A Java library used to build graphical user interfaces." },
  { word: "TALLY", clue: "Keep a running count of events or results." },
  { word: "TASKS", clue: "Units of work scheduled for a person, process, or agent." },
  { word: "TICKS", clue: "Small units of time or discrete steps in a simulation." },
  { word: "TOOLS", clue: "Utilities that help build, test, inspect, or maintain software." },
  { word: "TRACK", clue: "Monitor changes, work items, or system activity over time." },
  { word: "TRIAL", clue: "A single attempt or run of a test or experiment." },
  { word: "VALID", clue: "Conforming to expected rules, format, or constraints." },
  { word: "VIDEO", clue: "Moving visual media commonly encoded as a stream of frames." },
  { word: "VIEWS", clue: "Screens or representations of data presented to a user." },
  { word: "WIRES", clue: "Connections between components in a circuit or system diagram." }
];

window.DAILY_TECH_GUESSES = [...new Set([
  ...window.DAILY_TECH_WORDS.map((entry) => entry.word),
  "ABOUT", "AFTER", "AGAIN", "ALARM", "AUDIO", "BASIC", "BRAIN", "CHART", "CLICK",
  "CLOUD", "COUNT", "CRASH", "DRIVE", "EMAIL", "FETCH", "FILES", "FOCUS", "FRAME",
  "GAMES", "GRAPH", "GUARD", "INDEX", "LAYER", "LEARN", "LINKS", "MAGIC", "MOUSE",
  "NODES", "ORDER", "POWER", "PRINT", "RAISE", "RATES", "REACT", "READY", "ROUTE",
  "RULES", "SCORE", "SHARE", "SHORT", "SKILL", "SOLID", "SPACE", "SPLIT", "STATE",
  "STORE", "STYLE", "TABLE", "TIMER", "TYPES", "VALUE", "WATCH", "WRITE", "ZONES"
])];
