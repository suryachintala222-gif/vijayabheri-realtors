document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const header = document.querySelector('.header');
  const mobileNavToggle = document.querySelector('.mobile-nav-toggle');
  const navMenu = document.querySelector('.nav-menu');
  const navLinks = document.querySelectorAll('.nav-link');
  
  // Modal Elements
  const bookModal = document.getElementById('bookModal');
  const closeModalBtn = document.querySelector('.modal-close');
  const bookTriggers = document.querySelectorAll('.btn-book-trigger');
  const modalProjectSelect = document.getElementById('modalProject');
  
  // Forms
  const contactForm = document.getElementById('contactForm');
  const bookingForm = document.getElementById('bookingForm');
  const quickInquiryForm = document.getElementById('quickInquiryForm');

  // --- Scroll Event: Shrink Header ---
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('header-scrolled');
    } else {
      header.classList.remove('header-scrolled');
    }
  });

  // --- Mobile Navigation Menu ---
  if (mobileNavToggle && navMenu) {
    mobileNavToggle.addEventListener('click', () => {
      const icon = mobileNavToggle.querySelector('i');
      navMenu.classList.toggle('active');
      
      // Toggle menu icon between bars and times (close)
      if (navMenu.classList.contains('active')) {
        icon.className = 'fas fa-times';
      } else {
        icon.className = 'fas fa-bars';
      }
    });
  }

  // Close mobile nav when clicking a link
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      if (navMenu.classList.contains('active')) {
        navMenu.classList.remove('active');
        const icon = mobileNavToggle.querySelector('i');
        icon.className = 'fas fa-bars';
      }
    });
  });

  // --- Book Visit Modal Logic ---
  const openModal = (projectName = '') => {
    if (bookModal) {
      if (projectName && modalProjectSelect) {
        // Pre-select project in dropdown
        for (let i = 0; i < modalProjectSelect.options.length; i++) {
          if (modalProjectSelect.options[i].value === projectName) {
            modalProjectSelect.selectedIndex = i;
            break;
          }
        }
      }
      bookModal.classList.add('active');
      document.body.style.overflow = 'hidden'; // Lock background scroll
    }
  };

  const closeModal = () => {
    if (bookModal) {
      bookModal.classList.remove('active');
      document.body.style.overflow = ''; // Unlock scroll
    }
  };

  // Add click events to all booking buttons
  bookTriggers.forEach(button => {
    button.addEventListener('click', (e) => {
      e.preventDefault();
      const projectAttr = button.getAttribute('data-project') || '';
      openModal(projectAttr);
    });
  });

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', closeModal);
  }

  // Close modal when clicking on backdrop
  if (bookModal) {
    bookModal.addEventListener('click', (e) => {
      if (e.target === bookModal) {
        closeModal();
      }
    });
  }

  // Close modal on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && bookModal && bookModal.classList.contains('active')) {
      closeModal();
    }
  });

  // --- Styled Toast Alert System ---
  const showAlert = (message, type = 'success') => {
    // Remove existing alert if any
    const existingAlert = document.querySelector('.alert-popup');
    if (existingAlert) {
      existingAlert.remove();
    }

    // Create alert elements
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert-popup alert-${type}`;
    
    const icon = document.createElement('i');
    icon.className = type === 'success' ? 'fas fa-check-circle alert-icon' : 'fas fa-exclamation-circle alert-icon';
    
    const msgSpan = document.createElement('span');
    msgSpan.className = 'alert-message';
    msgSpan.textContent = message;

    alertDiv.appendChild(icon);
    alertDiv.appendChild(msgSpan);
    document.body.appendChild(alertDiv);

    // Trigger transition
    setTimeout(() => {
      alertDiv.classList.add('active');
    }, 50);

    // Auto close alert after 5 seconds
    setTimeout(() => {
      alertDiv.classList.remove('active');
      setTimeout(() => {
        alertDiv.remove();
      }, 400);
    }, 5000);
  };

  // --- Form Submission Handlers (AJAX) ---

  // Form submit helper
  const handleFormSubmit = async (formElement, endpoint, callback = null) => {
    const submitBtn = formElement.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.innerHTML;
    
    // Set loading state
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

    // Gather Form Data
    const formData = new FormData(formElement);
    const data = {};
    formData.forEach((value, key) => {
      data[key] = value;
    });

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (response.ok && result.success) {
        showAlert(result.message, 'success');
        formElement.reset();
        if (callback) callback();
      } else {
        showAlert(result.error || 'Something went wrong. Please try again.', 'error');
      }
    } catch (error) {
      console.error('Submission error:', error);
      showAlert('Failed to connect to server. Please check your internet connection and try again.', 'error');
    } finally {
      // Restore button state
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
    }
  };

  // Contact Page Form
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleFormSubmit(contactForm, '/api/contact');
    });
  }

  // Booking Modal Form
  if (bookingForm) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleFormSubmit(bookingForm, '/api/book', closeModal);
    });
  }

  // Quick Inquiry Form (Hero section on index.html)
  if (quickInquiryForm) {
    quickInquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleFormSubmit(quickInquiryForm, '/api/contact');
    });
  }
});
