(function () {
  var API_BASE =
    typeof window.UACJ_STRIPE_API !== 'undefined'
      ? window.UACJ_STRIPE_API
      : '';

  function qs(name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(window.location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  function formatMonto(n) {
    var parts = Number(n).toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function showError(msg) {
    var box = document.getElementById('pago-error');
    if (box) {
      box.textContent = msg;
      box.style.display = msg ? 'block' : 'none';
    }
  }

  async function init() {
    var referencia = qs('PR') || 'CE2380093355465334A60';
    var amount = qs('amount') || '2031.00';
    var matricula = qs('matricula') || '238009';
    var alumno = qs('alumno') || 'GONZALEZ MARRUFO MIGUEL ANGEL';

    setText('pago-total', '$ ' + formatMonto(amount) + ' MXN');
    setText('pago-referencia', referencia);
    setText('pago-matricula', matricula);
    setText('pago-alumno', alumno);

    var payBtn = document.getElementById('pago-submit');
    var loading = document.getElementById('pago-loading');
    payBtn.disabled = true;

    try {
      var cfgRes = await fetch(API_BASE + '/api/config');
      var cfg = await cfgRes.json();
      if (!cfg.publishableKey) throw new Error('No hay clave publicable de Stripe');

      var sessionRes = await fetch(API_BASE + '/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referencia: referencia,
          amountMxn: parseFloat(amount),
          matricula: matricula,
          alumno: alumno,
          email: '',
        }),
      });
      var sessionData = await sessionRes.json();
      if (!sessionRes.ok) throw new Error(sessionData.error || 'No se pudo iniciar el pago');

      var stripe = Stripe(cfg.publishableKey);
      var checkout = await stripe.initCheckout({
        fetchClientSecret: function () {
          return Promise.resolve(sessionData.clientSecret);
        },
        elementsOptions: {
          appearance: {
            theme: 'flat',
            variables: {
              colorPrimary: '#0078d4',
              colorBackground: '#ffffff',
              colorText: '#333333',
              colorTextSecondary: '#888888',
              colorDanger: '#c0392b',
              fontFamily: 'Arial, "Franklin Gothic Medium", sans-serif',
              fontSizeBase: '15px',
              spacingUnit: '3px',
              borderRadius: '0px',
            },
            rules: {
              '.Input': {
                border: 'none',
                borderBottom: '1px solid #bdbdbd',
                boxShadow: 'none',
                borderRadius: '0',
                padding: '10px 0 8px',
                backgroundColor: 'transparent',
              },
              '.Input:focus': {
                borderBottom: '1px solid #0078d4',
                boxShadow: 'none',
              },
              '.Label': {
                fontSize: '13px',
                color: '#9e9e9e',
                fontWeight: '400',
                marginBottom: '2px',
              },
              '.Tab': { border: 'none' },
            },
          },
        },
      });

      var paymentElement = checkout.createPaymentElement({
        wallets: { link: 'never' },
        layout: 'tabs',
        fields: {
          billingDetails: {
            name: 'never',
            address: { country: 'never', postalCode: 'never' },
          },
        },
      });
      paymentElement.mount('#payment-element');

      loading.style.display = 'none';
      document.getElementById('pago-country-field').style.display = 'block';
      payBtn.disabled = false;

      payBtn.addEventListener('click', async function () {
        showError('');
        payBtn.disabled = true;
        payBtn.textContent = 'Procesando…';

        var email = document.getElementById('pago-email').value.trim();
        var name = document.getElementById('pago-name').value.trim();
        var country = document.getElementById('pago-country').value;

        if (!email || !name) {
          showError('Ingresa correo y nombre.');
          payBtn.disabled = false;
          payBtn.textContent = 'PAY $' + formatMonto(amount);
          return;
        }

        try {
          await checkout.updateEmail(email);
          await checkout.updateBillingAddress({
            name: name,
            address: { country: country },
          });

          var result = await checkout.confirm({ redirect: 'if_required' });

          if (result.type === 'error') {
            showError(result.error.message || 'Error al procesar el pago');
            payBtn.disabled = false;
            payBtn.textContent = 'PAY $' + formatMonto(amount);
            return;
          }

          window.location.href = 'pagoExito.html';
        } catch (e) {
          showError(e.message || 'Error inesperado');
          payBtn.disabled = false;
          payBtn.textContent = 'PAY $' + formatMonto(amount);
        }
      });

      payBtn.textContent = 'PAY $' + formatMonto(amount);
    } catch (err) {
      loading.style.display = 'none';
      showError(
        err.message +
          '. Abre el sitio desde http://localhost:4242 (npm start en stripe-server/) con tus claves en .env.'
      );
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
