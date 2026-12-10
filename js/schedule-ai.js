// Subject + Priority row အသစ်တစ်ကြောင်း ထပ်ထည့်တဲ့ function
function addSubjectRow() {
  const subjectContainer = document.getElementById("subject-container");
  if (!subjectContainer) return;

  const subjectRow = document.createElement("div");
  subjectRow.className = "subject-row";
  subjectRow.innerHTML = `
    <input
      type="text"
      name="subject"
      class="subject-input"
      placeholder="eg., Coding Frontend"
      required
    />
    <select
      name="priority-select"
      class="priority-select"
    >
      <option value="High">High</option>
      <option value="Medium">Medium</option>
      <option value="Low">Low</option>
    </select>
    <button
      type="button"
      class="icon-btn"
      onclick="this.parentElement.remove()"
    >
      -
    </button>
  `;

  subjectContainer.appendChild(subjectRow);
}

// js/schedule-ai.js
document.addEventListener("DOMContentLoaded", () => {
  const scheduleForm = document.getElementById("schedule-form");
  if (scheduleForm) {
    scheduleForm.addEventListener("submit", handleScheduleSubmit);
  }
});

// စမ်းသပ်ချိန်မှာ true ထားပါ၊ Production တင်ရင် false ပြောင်းပါ
const TEST_MODE = false;

// Schedule form submit လုပ်တဲ့အခါ အလုပ်လုပ်မယ့် main function
async function handleScheduleSubmit(event) {
  event.preventDefault();

  // js/script.js ထဲက ဘုံ daily limit function ကို ခေါ်သုံးပါတယ်
  const canProceed = checkSharedDailyLimit(
    "stem_schedule_done",
    "#ai-schedule-result-section",
    "ယနေ့အတွက် အချိန်ဇယားဖန်တီးခွင့် (၁) ကြိမ် ပြည့်သွားပါပြီ။ မနက်ဖြန်မှ ပြန်လည်စမ်းသပ်ပေးပါ။",
    TEST_MODE,
  );

  if (!canProceed) return;

  const startTime = document.getElementById("start-time").value;
  const endTime = document.getElementById("end-time").value;
  const breakTime = document.getElementById("break-time").value;
  const generateBtn = document.getElementById("generate-btn");

  // ထပ်ထည့်ထားတဲ့ subject row တွေထဲက data တွေကို array ထဲ စုယူပါတယ်
  const subjectRows = document.querySelectorAll(".subject-row");
  const selectedSubjects = [];

  subjectRows.forEach((row) => {
    const subjectInput = row.querySelector('input[name="subject"]');
    const prioritySelect = row.querySelector('select[name="priority-select"]');
    const subjectValue = subjectInput ? subjectInput.value.trim() : "";
    const priorityValue = prioritySelect ? prioritySelect.value : "Medium";

    if (subjectValue) {
      selectedSubjects.push({
        subject: subjectValue,
        priority: priorityValue,
      });
    }
  });

  const originalText = generateBtn.innerText;
  generateBtn.innerText = "Generating Schedule...";
  generateBtn.disabled = true;

  const systemInstruction =
    "You are an expert academic time-management coach. You optimize daily learning structures using techniques like time-blocking based on user's available hours and strict break rules. You must respond ONLY in a valid JSON object format.";

  const userPrompt = `Create a strict, time-blocked study schedule based on these constraints:
- Total Available Window: From ${startTime} to ${endTime}
- Designated Break Duration: ${breakTime} between study blocks
- Subjects & Priorities to accommodate: ${JSON.stringify(selectedSubjects)}

Allocate more time blocks or earlier slots to 'High' priority subjects. Include the breaks dynamically.
Output the response exactly in this JSON structure:
{
  "timeManagementFramework": "Framework Name (e.g., Time-Blocking Matrix)",
  "overallStrategy": "Brief summary of how the priorities were managed",
  "scheduleSlots": [
    {
      "time": "HH:MM AM/PM - HH:MM AM/PM",
      "activity": "Study: [Subject Name] / Break Time / Review",
      "priorityTag": "High / Medium / Low / None",
      "tasks": ["Task details or subtopics to cover"]
    }
  ]
}`;

  try {
    const response = await fetch("/.netlify/functions/generate-schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ systemInstruction, userPrompt }),
    });

    if (!response.ok) {
      showSharedSystemError(
        "#ai-schedule-result-section",
        "အချိန်ဇယား ဖန်တီးပေးသည့် Server ချိတ်ဆက်မှု အဆင်မပြေဖြစ်နေပါသည်။",
      );
      return;
    }

    const data = await response.json();
    const aiText = data.choices[0].message.content;
    const scheduleData = JSON.parse(aiText);

    localStorage.setItem("stem_schedule_done", "true");
    displayScheduleResult(scheduleData);
  } catch (error) {
    console.error("Error:", error);
    showSharedSystemError(
      "#ai-schedule-result-section",
      "ကွန်ရက်ချိတ်ဆက်မှု ချို့ယွင်းနေပါသည်။ အင်တာနက်လိုင်း ပြန်လည်စစ်ဆေးပေးပါ။",
    );
  } finally {
    generateBtn.innerText = originalText;
    generateBtn.disabled = false;
  }
}

// AI ဆီက ပြန်လာတဲ့ schedule data ကို screen ပေါ်မှာ card တွေအဖြစ် ပြသတဲ့ function
function displayScheduleResult(data) {
  const parentContainer = document.querySelector("main") || document.body;
  let resultSection = document.getElementById("ai-schedule-result-section");

  // Result section မရှိသေးရင် အသစ်တစ်ခု ဆောက်ထည့်ပါတယ်
  if (!resultSection) {
    resultSection = document.createElement("section");
    resultSection.id = "ai-schedule-result-section";
    parentContainer.appendChild(resultSection);
  }

  const slotsHtml = data.scheduleSlots
    .map((slot) => {
      const isBreak = slot.activity.toLowerCase().includes("break");
      const cardClass = isBreak
        ? "timeline-card break-card"
        : "timeline-card study-card";

      const priorityBadge =
        !isBreak && slot.priorityTag !== "None"
          ? `<span class="badge badge-${slot.priorityTag.toLowerCase()}">${slot.priorityTag} Priority</span>`
          : "";

      const tasksHtml =
        slot.tasks && slot.tasks.length > 0
          ? `<ul>${slot.tasks.map((task) => `<li>${task}</li>`).join("")}</ul>`
          : "";

      return `
        <div class="${cardClass}">
          <div class="timeline-time-box">
            <span class="time-text">⏰ ${slot.time}</span>
          </div>
          <div class="timeline-body-box">
            <div class="timeline-title-row">
              <h4>${slot.activity}</h4>
              ${priorityBadge}
            </div>
            ${tasksHtml}
          </div>
        </div>
      `;
    })
    .join("");

  resultSection.innerHTML = `
    <div class="schedule-output-wrapper">
      <div class="schedule-output-header">
        <h3 class="output-title">🎯 AI Generated Smart Schedule</h3>
        <p class="output-framework"><strong>Framework:</strong> ${data.timeManagementFramework}</p>
        <p class="output-strategy"><strong>Strategy:</strong> ${data.overallStrategy}</p>
      </div>
      <div class="timeline-container">
        ${slotsHtml}
      </div>
    </div>
  `;

  resultSection.scrollIntoView({ behavior: "smooth" });
}
