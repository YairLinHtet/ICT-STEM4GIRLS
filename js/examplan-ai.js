function addSubPri() {
  const rowContainer = document.getElementById("sub-pri-container");
  const newRow = document.createElement("div");
  newRow.className = "sub-pri-row";
  newRow.innerHTML = `<input
                  type="text"
                  name="subject"
                  id="sub-input"
                  placeholder="New Subject"
                  required
                />
                <select
                  name="pri-select"
                  id="pri-select"
                  class="priority-select"
                >
                  <option value="High">HIGH</option>
                  <option value="Mid">MID</option>
                  <option value="Low">LOW</option>
                </select>
                <button
                  name="addSubPriRow"
                  class="icon-btn"
                  onclick="this.parentElement.remove()"
                >
                  -
                </button>`;

  rowContainer.appendChild(newRow);
}
