const viewport = document.getElementById('carousel-viewport');
        const productGrid = document.getElementById('product-grid');
        const prevBtn = document.getElementById('prev-btn');
        const nextBtn = document.getElementById('next-btn');
        const dotsContainer = document.getElementById('dots-container');
        const cardElements = productGrid.querySelectorAll('.product-card');

        // State variables
        // currentScrollIndex tracks the index of the leftmost visible card for MANUAL/DOT navigation (page stops)
        let currentScrollIndex = 0;
        // currentAutoCardIndex tracks the index of the leftmost card for AUTOMATIC (single card) movement
        let currentAutoCardIndex = 0;
        let totalCards = cardElements.length;
        let cardsPerView = 1;
        let cardScrollWidth = 0; // The width of a single card + its margin (space-x-6 = 24px)

        // Auto-scroll variables
        let autoScrollInterval;
        const AUTO_SCROLL_DELAY = 3000; // 3 seconds for automatic move
        const INTERACTION_PAUSE_DELAY = 5000; // 5 seconds pause after user interaction

        // --- Helper Functions ---

        const getCardsPerView = () => {
            // Determine how many cards are fully visible based on media query breakpoints
            if (window.innerWidth >= 1024) return 4; // lg
            if (window.innerWidth >= 640) return 2; // sm
            return 1; // default (mobile)
        };

        const getCardScrollWidth = () => {
            // Get the width of the first card plus the gap (space-x-6 = 24px in Tailwind config)
            if (cardElements.length > 0) {
                // We use offsetWidth which includes padding and borders, then add the gap (24px for space-x-6)
                // Note: 24px is 1.5rem, which is the value for space-x-6
                return cardElements[0].offsetWidth + 24;
            }
            return 0;
        };

        const updateDots = () => {
            cardsPerView = getCardsPerView();
            // Total stops are the number of positions the carousel can be scrolled to for manual navigation
            const totalStops = Math.max(0, totalCards - cardsPerView + 1);
            let dotsHtml = '';

            // Generate dots dynamically (one dot per scroll stop/page index)
            for (let i = 0; i < totalStops; i++) {
                // The dot checks against currentScrollIndex (the manual page index)
                const isActive = i === currentScrollIndex;
                const dotClass = isActive ? 'bg-gray-900' : 'bg-gray-300';
                dotsHtml += `<span data-index="${i}" class="w-2.5 h-2.5 rounded-full cursor-pointer transition-colors ${dotClass}"></span>`;
            }
            dotsContainer.innerHTML = dotsHtml;

            // Re-attach listeners to the newly created dots
            dotsContainer.querySelectorAll('span').forEach(dot => {
                dot.addEventListener('click', () => {
                    userInteractionHandler(); // Pause auto-scroll on dot click
                    const index = parseInt(dot.getAttribute('data-index'));
                    currentScrollIndex = index; // Update manual index
                    scrollToIndex();
                });
            });
        };

        const updateButtonState = () => {
            const isScrollable = totalCards > cardsPerView;
            // Calculate the index of the last scroll position
            const maxPageIndex = Math.max(0, totalCards - cardsPerView);

            // If not scrollable, disable both
            if (!isScrollable) {
                prevBtn.disabled = true;
                nextBtn.disabled = true;
            } else {
                // If scrollable, disable/enable based on position
                prevBtn.disabled = currentScrollIndex === 0;
                nextBtn.disabled = currentScrollIndex >= maxPageIndex;
            }

            // Apply visual disabled style (Tailwind classes)
            [prevBtn, nextBtn].forEach(btn => {
                btn.classList.toggle('opacity-50', btn.disabled);
                btn.classList.toggle('cursor-not-allowed', btn.disabled);
            });
        };

        const scrollToIndex = () => {
            // This function handles MANUAL scroll (buttons/dots) based on currentScrollIndex (page index)
            const scrollDistance = currentScrollIndex * cardScrollWidth;

            viewport.scrollTo({
                left: scrollDistance,
                behavior: 'smooth'
            });

            // Sync the automatic index to the manual index
            currentAutoCardIndex = currentScrollIndex;

            updateDots();
            updateButtonState();
        };

        // --- Auto-Scroll Logic (Modified for single card movement) ---

        const startAutoScroll = () => {
            // Clear any existing interval first
            clearInterval(autoScrollInterval);

            // Start auto-scroll only if the carousel is scrollable
            if (totalCards <= cardsPerView) {
                return;
            }

            autoScrollInterval = setInterval(() => {
                // 1. Determine the maximum index for a single card shift (totalCards - 1)
                const maxCardIndex = totalCards - 1;

                // 2. Increment single card index, or loop back to 0
                if (currentAutoCardIndex < maxCardIndex) {
                    currentAutoCardIndex++; // Move by one single card
                } else {
                    currentAutoCardIndex = 0; // Loop back to the start (Auto-scroll still loops)
                }

                // 3. Calculate scroll distance based on the single card index
                const scrollDistance = currentAutoCardIndex * cardScrollWidth;

                viewport.scrollTo({
                    left: scrollDistance,
                    behavior: 'smooth'
                });

                // 4. Update the manual/dot index (currentScrollIndex) for DOT DISPLAY only.
                // We clamp the single card index to the max page index for dot visualization.
                const maxPageIndex = totalCards - cardsPerView;
                currentScrollIndex = Math.min(currentAutoCardIndex, maxPageIndex);

                updateDots();
                // We don't update button state in auto-scroll since it loops and buttons are disabled after user interaction anyway
            }, AUTO_SCROLL_DELAY);
        };

        // Function to handle user interaction (stop and restart auto-scroll)
        const userInteractionHandler = () => {
            // Stop the current interval immediately
            clearInterval(autoScrollInterval);

            // Restart the interval after a brief pause
            if (totalCards > cardsPerView) {
                // Use a timeout to ensure the user action has registered before restarting
                setTimeout(startAutoScroll, INTERACTION_PAUSE_DELAY);
            }
        };


        // --- Event Handlers (Non-Looping Logic for Page Scrolls) ---

        nextBtn.addEventListener('click', () => {
            userInteractionHandler(); // Pause auto-scroll on click
            const maxIndex = totalCards - cardsPerView;
            // Only move if there is room to scroll forward (non-looping)
            if (totalCards > cardsPerView && currentScrollIndex < maxIndex) {
                currentScrollIndex++;
                scrollToIndex();
            }
        });

        prevBtn.addEventListener('click', () => {
            userInteractionHandler(); // Pause auto-scroll on click
            // Only move if the current index is greater than 0 (non-looping)
             if (totalCards > cardsPerView && currentScrollIndex > 0) {
                currentScrollIndex--;
                scrollToIndex();
            }
        });

        // Handle resize events to maintain responsive state
        const handleResize = () => {
            cardsPerView = getCardsPerView();
            cardScrollWidth = getCardScrollWidth();

            const maxIndex = totalCards - cardsPerView;

            // Ensure the manual index (page stops) is valid after resize
            currentScrollIndex = Math.min(currentScrollIndex, maxIndex);
            currentScrollIndex = Math.max(0, currentScrollIndex); 
            
            // Ensure the auto index (single card stops) is valid after resize
            const maxCardIndex = totalCards - 1;
            currentAutoCardIndex = Math.min(currentAutoCardIndex, maxCardIndex);
            currentAutoCardIndex = Math.max(0, currentAutoCardIndex);
            
            // Re-sync the visible card index based on the manual page index
            currentAutoCardIndex = currentScrollIndex;
            
            scrollToIndex(); // Recalculate and scroll to the correct position
            
            // Re-evaluate and potentially start auto-scroll after resize
            startAutoScroll(); 
        };

        window.addEventListener('resize', handleResize);

        // --- Initialization ---
        
        // Initial setup on window load
        window.onload = () => {
            handleResize();
            // The first call to startAutoScroll is handled inside handleResize()
        };

        // Fallback initialization if onload is delayed
        if (viewport && cardElements.length > 0) {
            handleResize();
        }