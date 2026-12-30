async function fetchMealRecommendation(category) {
        try {
            const response = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${category}`);
            const data = await response.json();
            if (data.meals && data.meals.length > 0) {
                // Return a random meal from the category
                return data.meals[Math.floor(Math.random() * data.meals.length)];
            }
        } catch (e) {
            console.error("API Error", e);
        }
        return null;
    }

    document.getElementById('bmiForm').addEventListener('submit', async function(e) {
        e.preventDefault();

        const name = document.getElementById('userName').value;
        const age = document.getElementById('userAge').value;
        const mobile = document.getElementById('userMobile').value;
        const gender = document.getElementById('userGender').value;
        const height = parseFloat(document.getElementById('height').value);
        const weight = parseFloat(document.getElementById('weight').value);
        const activity = document.getElementById('userActivity').value;
        const food = document.getElementById('userFood').value;
        const medical = document.getElementById('userMedical').value;
        const submitBtn = document.getElementById('submitBtn');
        const loader = document.getElementById('loadingIndicator');
        const loadText = document.getElementById('loadingText');
        const resultContainer = document.getElementById('resultContainer');
        const bmiCircle = document.getElementById('bmiValueCircle');
        const categoryDisplay = document.getElementById('bmiCategory');
        const planContent = document.getElementById('planContent');
        const foodPref = document.getElementById('userFood').value;

        const payload = {
                        name: name,
                        phone: mobile,
                        inquiry_type: 'Diet Plan Request',
                        message: `Name: ${name}, Age: ${age}, Gender : ${gender}, Weight: ${weight}, Height: ${height}, Activity Level: ${activity}, Food Preference: ${food}, Medical Condition: ${medical}`
                    };


        try {
            const response = await fetch('/contact_me', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });


        } catch (error) {
            console.log(error);
        }

        if (height > 0 && weight > 0) {
            submitBtn.disabled = true;
            loader.style.display = 'inline-block';
            loadText.style.display = 'inline';

            const hMeters = height / 100;
            const bmi = (weight / (hMeters * hMeters)).toFixed(1);

            let category = "";
            let color = "#ff9100";
            let tips = [];

            if (bmi < 18.5) {
                category = "Underweight";
                color = "#3498db";
                tips = ["Eat nutrient-dense, high-calorie meals.", "Add healthy fats like nuts and avocado.", "Include 20g-30g protein per meal.", "Avoid drinking water before meals.", "Focus on muscle-building exercise."];
            }
            else if (bmi <= 24.9) {
                category = "Normal";
                color = "#2ecc71";
                tips = ["Maintain current balanced calorie intake.", "Stay consistent with daily hydration.", "Keep a mix of cardio and strength.", "Prioritize whole grains over refined.", "Get 7-8 hours of quality sleep."];
            }
            else if (bmi <= 29.9) {
                category = "Overweight";
                color = "#ffd600";
                tips = ["Focus on controlled portion sizes.", "Increase fiber-rich vegetable intake.", "Swap sugary drinks for water/tea.", "Aim for 10,000 steps every day.", "Reduce high-calorie processed snacks."];
            }
            else {
                category = "Obese";
                color = "#e74c3c";
                tips = ["Prioritize high-protein, low-carb meals.", "Eliminate all added refined sugars.", "Practice mindful eating to avoid bingeing.", "Consult professional for medical checkup.", "Start with low-impact daily movement."];
            }

            try {
                // Fetch a real meal from free API
                const meal = await fetchMealRecommendation(foodPref);

                // Update UI
                bmiCircle.innerText = bmi;
                bmiCircle.style.borderColor = color;
                bmiCircle.style.color = color;
                categoryDisplay.innerText = category;
                categoryDisplay.style.color = color;

                planContent.innerHTML = tips.map(text => `
                    <div class="suggestion-item" style="border-left-color: ${color}">
                        ${text}
                    </div>
                `).join('');

                if (meal) {
                    document.getElementById('mealImg').src = meal.strMealThumb;
                    document.getElementById('mealTitle').innerText = meal.strMeal;
                    document.getElementById('mealRecommendation').style.display = 'block';
                }

                resultContainer.style.display = 'block';
                resultContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } catch (err) {
                console.error(err);
            } finally {
                submitBtn.disabled = false;
                loader.style.display = 'none';
                loadText.style.display = 'none';
            }
        }
    });

    function get_custom_plan() {
    const name = document.getElementById('userName').value;
    const age = document.getElementById('userAge').value;
    const gender = document.getElementById('userGender').value;
    const weight = document.getElementById('weight').value;
    const height = document.getElementById('height').value;
    const foodPref = document.getElementById('userFood').value;
    const medical = document.getElementById('userMedical').value;
    const bmi = document.getElementById('bmiValueCircle').innerText;
    const category = document.getElementById('bmiCategory').innerText;
    const recomendation = document.getElementById('mealTitle').innerText;
        const phoneNumber = "919098929469"; // Include country code, no '+'
        const raw_message = `Hello! I want my customized diet plan. Name: ${name} Age: ${age} Gender: ${gender} Weight: ${weight} Height: ${height} Food Preference: ${foodPref} Medical Condition: ${medical} BMI: ${bmi} Category: ${category} Meal Recommendation: ${recomendation} Concultation Fee 299 INR.`;
        const message = encodeURIComponent(raw_message);
        const whatsappUrl = `https://wa.me/${phoneNumber}?text=${message}`;

        // To trigger it:
        window.open(whatsappUrl, '_blank');
    }