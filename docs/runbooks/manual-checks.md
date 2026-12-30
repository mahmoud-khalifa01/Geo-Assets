# Runbook: manual checks for people and devices (TASK-032)

Two checks need people and real devices, so no script can replace them: the usability test (TC-128)
and the browsers on physical phones (TC-107, TC-130). Record the results in the tables here, with
the date and the name of the person who ran them. Leave a cell empty when it was not done.

## Reaching the application from a phone

The Docker Compose stack listens on this computer only. Use the public demo
([public-demo.md](public-demo.md)) for phones: the camera and the location need HTTPS with a
certificate that the phone trusts.

## Usability test (TC-128, NFR-USA-001)

**Goal:** at least 4 of 5 target users finish both tasks without help. An Admin who has seen the form
once registers an asset on a phone within 2 minutes.

**People:** five who would use the system, not members of the project team.
**Before each session:** a new `demo.admin` sign-in, Arabic interface, map screen open.
**Moderator:** read the task aloud, then keep quiet. Help only after two minutes without progress, and
then mark the task as "with help". Do not explain the screen beforehand.

بطاقة المهام (تُقرأ على المشارك):

1. "أمامك عمود إنارة جديد بحالة جيدة. سجّله في النظام في المكان الذي أحدده لك على الخريطة."
2. "ابحث عن العمود الذي سجّلته، ثم اعرضه على الخريطة."
3. (للمدير فقط، على الهاتف، بعد تجربة واحدة) "سجّل شجرة تحتاج إلى صيانة في مكانك الحالي، مع صورة."

| #   | Date | Role of the person | Device | Task 1: alone / with help / failed | Task 2 | Task 3 time | Remarks |
| --- | ---- | ------------------ | ------ | ---------------------------------- | ------ | ----------- | ------- |
| 1   |      |                    |        |                                    |        |             |         |
| 2   |      |                    |        |                                    |        |             |         |
| 3   |      |                    |        |                                    |        |             |         |
| 4   |      |                    |        |                                    |        |             |         |
| 5   |      |                    |        |                                    |        |             |         |

## Physical phones (TC-107, TC-130)

| Check                                                                 | iPhone, Safari | Android, Chrome |
| --------------------------------------------------------------------- | -------------- | --------------- |
| Model and version                                                     |                |                 |
| Sign in, sign out                                                     |                |                 |
| Map: move with one finger, zoom with two, "go to my location"         |                |                 |
| Register an asset with a photo from the camera, then from the gallery |                |                 |
| Edit and archive that asset                                           |                |                 |
| Filter sheet, sidebar, language switch, dark mode                     |                |                 |
| Keyboard does not cover the field being typed in                      |                |                 |
| Tested by, date                                                       |                |                 |
