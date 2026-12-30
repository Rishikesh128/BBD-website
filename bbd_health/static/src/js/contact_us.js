async function handleFormSubmit(e) {
            e.preventDefault();
            const btn = document.getElementById('submitBtn');
            const originalText = btn.innerHTML;

            // Show loading state
            btn.disabled = true;
            btn.innerHTML = 'Sending...';

            // Simulate API call
                name = document.getElementById('firstName').value;
                email = document.getElementById('email').value;
                phone = document.getElementById('phNumber').value;
                inquiry_type = document.getElementById('topic').value;
                message = document.getElementById('message').value;

                const payload = {
                        name: name,
                        email: email,
                        phone: phone,
                        inquiry_type: inquiry_type,
                        message: message
                    };

                try {
                    const response = await fetch('/contact_me', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify(payload),
                    });

                    const result = await response.json();
                    if (result.result.status === 'success') {
                        document.getElementById('contactForm').style.display = 'none';
                        document.getElementById('actual_message').innerText = result.result.message;
                        document.getElementById('successMessage').style.display = 'block';
                        btn.disabled = false;
                        btn.innerHTML = originalText;
                    } else {
                        document.getElementById('contactForm').style.display = 'none';
                        document.getElementById('actual_message').innerText = result.result.message;
                        document.getElementById('successMessage').style.display = 'block';
                        btn.disabled = false;
                        btn.innerHTML = originalText;
                    }
                } catch (error) {
                    document.getElementById('contactForm').style.display = 'none';
                    document.getElementById('actual_message').innerText = 'An error occurred while sending your message. Please try again later.';
                    document.getElementById('successMessage').style.display = 'block';
                    btn.disabled = false;
                    btn.innerHTML = originalText;
                }
            setTimeout(() => {
                // Hide form, show success
                document.getElementById('contactForm').style.display = 'none';
                document.getElementById('successMessage').style.display = 'block';

                // Reset button for next time
                btn.disabled = false;
                btn.innerHTML = originalText;
            }, 1500);
        }

        function resetForm() {
            document.getElementById('contactForm').reset();
            document.getElementById('successMessage').style.display = 'none';
            document.getElementById('contactForm').style.display = 'block';
        }