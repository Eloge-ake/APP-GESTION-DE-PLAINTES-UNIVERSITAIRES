
const connexionForm = document.querySelector(".connexionForm");

const emailInput = document.querySelector(".emailInput");
const passwordInput = document.querySelector(".passwordInput");

if (connexionForm) {

    connexionForm.addEventListener("submit", (event) => {

        event.preventDefault();

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const role = connexionForm.dataset.role;

        console.log({
            email,
            password,
            role
        });

    });

}
