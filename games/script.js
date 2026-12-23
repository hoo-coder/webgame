let count = 0;
const output = document.querySelector("#count");
const message = document.querySelector("#message");

function render() {
    output.textContent = count;
    if (count === 20) {
        message.textContent = "최대 점수";
    } else if (count >= 10) {
        message.textContent = "목표 달성!";
    } else {
        message.textContent = "계속 도전하세요.";
    }
}

document.querySelector("#plus").addEventListener("click", () => {
    if (count < 20) {
        count += 1;
        render();
    }
});
document.querySelector("#minus").addEventListener("click", () => {
    count = Math.max(0, count - 1);
    render();
});
document.querySelector("#reset").addEventListener("click", () => {
    count = 0;
    render();
});
render();