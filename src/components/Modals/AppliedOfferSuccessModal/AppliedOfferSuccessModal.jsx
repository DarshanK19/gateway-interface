import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useCheckoutStore } from '../../../context/CheckoutContext';
import { resolveAssetUrl } from '../../../utils/sessionConfigHelpers';

export default function AppliedOfferSuccessModal() {
  const store = useCheckoutStore();
  const appliedOffer = store((state) => state.appliedOffer);
  const closeModal = store((state) => state.closeModal);
  
  const canvasRef = useRef(null);
  const animationRunningRef = useRef(false);
  const fadingOutRef = useRef(false);
  const confettiRef = useRef([]);

  const colors = [
    { front: 'red', back: 'darkred' },
    { front: 'green', back: 'darkgreen' },
    { front: 'blue', back: 'darkblue' },
    { front: 'yellow', back: 'darkyellow' },
    { front: 'orange', back: 'darkorange' },
    { front: 'pink', back: 'darkpink' },
    { front: 'purple', back: 'darkpurple' },
    { front: 'turquoise', back: 'darkturquoise' },
  ];

  const confettiCount = 300;
  const gravity = 0.5;
  const terminalVelocity = 5;
  const drag = 0.075;

  const randomRange = (min, max) => Math.random() * (max - min) + min;

  const initConfetti = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    confettiRef.current = [];
    const isMobile = window.innerWidth <= 768;
    const scaleValue = isMobile ? 0.5 : 1;

    for (let i = 0; i < confettiCount; i++) {
      confettiRef.current.push({
        color: colors[Math.floor(randomRange(0, colors.length))],
        dimensions: { x: randomRange(10, 20), y: randomRange(10, 30) },
        position: { x: randomRange(0, canvas.width), y: canvas.height - 1 },
        rotation: randomRange(0, 2 * Math.PI),
        scale: { x: scaleValue, y: scaleValue },
        velocity: { x: randomRange(-25, 25), y: randomRange(0, -50) },
        opacity: 1,
      });
    }
  };

  const renderConfetti = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    confettiRef.current.forEach((confetto, index) => {
      let width = confetto.dimensions.x * confetto.scale.x;
      let height = confetto.dimensions.y * confetto.scale.y;

      ctx.translate(confetto.position.x, confetto.position.y);
      ctx.rotate(confetto.rotation);

      confetto.velocity.x -= confetto.velocity.x * drag;
      confetto.velocity.y = Math.min(confetto.velocity.y + gravity, terminalVelocity);
      confetto.velocity.x += Math.random() > 0.5 ? Math.random() : -Math.random();

      confetto.position.x += confetto.velocity.x;
      confetto.position.y += confetto.velocity.y;

      if (!animationRunningRef.current) {
        confetto.opacity -= 0.01;
        if (confetto.opacity <= 0) {
          confettiRef.current.splice(index, 1);
        }
      }

      ctx.globalAlpha = confetto.opacity;
      ctx.fillStyle = confetto.scale.y > 0 ? confetto.color.front : confetto.color.back;
      ctx.fillRect(-width / 2, -height / 2, width, height);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    });

    ctx.globalAlpha = 1;

    if (confettiRef.current.length > 0) {
      requestAnimationFrame(renderConfetti);
    } else {
      if (!fadingOutRef.current) {
        fadingOutRef.current = true;
        canvas.style.transition = 'opacity 1s ease';
        canvas.style.opacity = '0';
        setTimeout(() => {
          if (canvas) {
            canvas.style.display = 'none';
            canvas.style.opacity = '1';
            canvas.style.transition = '';
          }
          fadingOutRef.current = false;
        }, 5000);
      }
    }
  };

  const startConfetti = () => {
    if (animationRunningRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    animationRunningRef.current = true;
    fadingOutRef.current = false;
    canvas.style.display = 'block';
    canvas.style.opacity = '1';
    canvas.style.transition = '';

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    initConfetti();
    renderConfetti();

    setTimeout(() => {
      animationRunningRef.current = false;
    }, 6000);
  };

  useEffect(() => {
    setTimeout(startConfetti, 100);
    
    // Auto close modal after 2 seconds
    const timer = setTimeout(() => {
      closeModal();
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!appliedOffer) return null;

  const modalHtml = (
    <div className="modal-overlay--panel" role="presentation">
      <div className="modal applied-offer-modal active" id="applied-offer-modal" style={{ display: 'block' }}>
        <div className="modal-content">
          <div className="modal-body">
            <div className="apply-coupon-data">
              <div className="apply-coupon-title green-text">
                <i>
                  <svg viewBox="0 0 48.36 48.36" width="28" height="28">
                    <use xlinkHref="#badge-check-icon" />
                  </svg>
                </i>
                <span className="green-text">Offer Applied</span>
              </div>
              <div className="apply-coupon-banks">
                <img src={resolveAssetUrl(appliedOffer.bankIcon || '/svg/netbanking/HDFC.svg')} alt="Bank" />
                <span className="apply-cbank-title">{appliedOffer.bankName || 'Discount Applied'}</span>
              </div>
              <div className="app-discount">
                <span className="coupon-code-bg" />
                <span className="primary-link">{appliedOffer.label || appliedOffer.code}</span>
              </div>
            </div>
            <canvas className="confetti" id="canvas" ref={canvasRef}></canvas>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    const root = document.querySelector('.main-section') || document.body;
    return createPortal(modalHtml, root);
  }
  
  return modalHtml;
}
