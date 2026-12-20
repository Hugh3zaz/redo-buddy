# Redo Buddy: a study buddy that makes the same mistakes you did.
# Piece 1: add a mistake, show all mistakes, save them to a file.

import json
import os
from datetime import date, timedelta

FILE_NAME = "mistakes.json"
DAYS_UNTIL_REDO = 2
TYPES = {"K": "Knowledge", "M": "Method", "C": "Careless"}


def load_mistakes():
    """Read the saved mistakes. If there is no file yet, start with an empty list."""
    if not os.path.exists(FILE_NAME):
        return []
    with open(FILE_NAME, "r", encoding="utf-8") as file:
        return json.load(file)


def save_mistakes(mistakes):
    """Write the whole list of mistakes to the file."""
    with open(FILE_NAME, "w", encoding="utf-8") as file:
        json.dump(mistakes, file, indent=2, ensure_ascii=False)


def ask(question):
    """Keep asking until the user types something."""
    while True:
        answer = input(question).strip()
        if answer != "":
            return answer
        print("Please type something.")


def ask_type():
    """Keep asking until the user types K, M or C."""
    while True:
        answer = ask("Type: K = Knowledge, M = Method, C = Careless: ").upper()
        if answer in TYPES:
            return answer
        print("Please type K, M or C.")


def next_id(mistakes):
    """The new id is one more than the biggest id so far."""
    biggest = 0
    for mistake in mistakes:
        if mistake["id"] > biggest:
            biggest = mistake["id"]
    return biggest + 1


def add_mistake(mistakes):
    """Ask for the details, add the mistake to the list and save it."""
    today = date.today()
    redo_day = today + timedelta(days=DAYS_UNTIL_REDO)
    mistake = {
        "id": next_id(mistakes),
        "subject": ask("Subject: "),
        "topic": ask("Topic: "),
        "type": ask_type(),
        "question": ask("The question: "),
        "wrong_answer": ask("Your wrong answer: "),
        "right_answer": ask("The right answer: "),
        "note": input("Why was it wrong? (you can skip this): ").strip(),
        "date_added": today.isoformat(),
        "next_redo": redo_day.isoformat(),
        "status": "open",
    }
    mistakes.append(mistake)
    save_mistakes(mistakes)
    print("Saved! Buddy will get this wrong on", redo_day.isoformat())


def show_mistakes(mistakes):
    """Print every mistake."""
    if len(mistakes) == 0:
        print("No mistakes saved yet.")
        return
    for mistake in mistakes:
        print()
        print("#" + str(mistake["id"]), mistake["subject"], "-", mistake["topic"],
              "(" + TYPES[mistake["type"]] + ")")
        print("  Question:    ", mistake["question"])
        print("  Wrong answer:", mistake["wrong_answer"])
        print("  Right answer:", mistake["right_answer"])
        print("  Next redo:   ", mistake["next_redo"])


def main():
    mistakes = load_mistakes()
    print("Hi, I'm Buddy! I make the same mistakes you do.")
    while True:
        print()
        print("1 = Add a mistake")
        print("2 = Show all mistakes")
        print("3 = Quit")
        choice = input("Choose: ").strip()
        if choice == "1":
            add_mistake(mistakes)
        elif choice == "2":
            show_mistakes(mistakes)
        elif choice == "3":
            print("Bye!")
            break
        else:
            print("Please type 1, 2 or 3.")


if __name__ == "__main__":
    main()
