#!/usr/bin/env python3
"""Restore ten-part weekly plans from the backup and current lesson specs.

Writes only ready-to-teach plan Markdown for weeks 02-15. Run after
build_guided_course.py; this tool never runs that generator or syncs public files.
"""

from __future__ import annotations

import argparse
import ast
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))


BACKUP_NAME = "สำรองก่อนปรับ15สัปดาห์_2026-10-13.zip"
READY_NAME = "ชุดพร้อมสอน_31901-2012"
# สัปดาห์ที่ 10 เป็นแผนวิจัยในชั้นเรียนที่เขียนแยก (ดูโฟลเดอร์ วิจัยในชั้นเรียน_Modeling_สัปดาห์10) จึงไม่สร้างใหม่จากไฟล์สำรอง
NORMAL_WEEKS = (2, 3, 4, 5, 6, 7, 9, 11, 12, 13)
HANDWRITTEN_WEEKS = (10,)
SPECIAL_WEEKS = (8, 14, 15)
SECTION_NAMES = (
    "ผลลัพธ์การเรียนรู้ระดับหน่วยการเรียน",
    "อ้างอิงมาตรฐาน/เชื่อมโยงกลุ่มอาชีพ",
    "สมรรถนะประจำหน่วย",
    "จุดประสงค์เชิงพฤติกรรม",
    "สาระการเรียนรู้",
    "กิจกรรมการเรียนรู้",
    "สื่อและแหล่งการเรียนรู้",
    "หลักฐานการเรียนรู้",
    "การวัดและประเมินผล",
    "บันทึกผลหลังการจัดการเรียนรู้",
)
TOPICS = {
    2: "อ่าน CSV และ Excel ตรวจโครงสร้าง และจัดทำพจนานุกรมข้อมูล",
    3: "ตรวจค่าว่าง แถวซ้ำ และค่าผิดช่วงพร้อมหลักฐาน",
    4: "รายงานจำนวนและร้อยละของปัญหา พร้อมส่งออกตารางรายงาน",
    5: "จัดเตรียมสำเนาข้อมูล บันทึกการเปลี่ยน และเผยแพร่ข้อมูลสรุป",
    6: "ตรวจคีย์ เชื่อมตารางสินค้าและรายการขาย และคำนวณยอดเงิน",
    7: "กำหนดตัวชี้วัด จัดกลุ่ม และสร้างตารางสรุปตามวันและหมวดสินค้า",
    8: "ทบทวน สอบกลางภาครายบุคคล และซ่อมเสริมตามผลการประเมิน",
    9: "จัดข้อมูลตามเวลา ค่าเฉลี่ยเคลื่อนที่ และค่าฐานพร้อมข้อจำกัด",
    10: "ทบทวนและต่อยอดการตรวจคีย์ การเชื่อมตาราง และการคำนวณตัวชี้วัดด้วยข้อมูลชุดใหม่ (วิจัยในชั้นเรียน)",
    11: "กำหนดผู้ชมและ Storyboard แล้วสร้างกราฟแท่ง กราฟเส้น และกราฟกระจายด้วย Plotly และการส่งออก HTML",
    12: "Dashboard ที่ใช้ข้อมูลร่วมกันและตัวเลือกข้อมูลที่ตรวจสอบได้",
    13: "ตรวจหลักฐานและสื่อสารผลวิเคราะห์เพื่อการตัดสินใจ",
    14: "ตรวจแฟ้มและนำเสนอโครงงาน Pipeline ครบวงจร",
    15: "ทบทวน ตรวจแฟ้ม สอบปลายภาค และสะท้อนการเรียนรู้",
}
SPECIAL_GOALS = {
    8: [
        "แสดงความรู้และปฏิบัติรายบุคคลในขอบเขตสัปดาห์ที่ 1–7 ได้",
        "ตรวจและอธิบายเหตุผลของการนำเข้า จัดเตรียม เชื่อม และสรุปข้อมูลได้",
        "ทบทวนด้วยแบบฝึกจำลองก่อนสอบ และระบุจุดที่ต้องทบทวนเพิ่มเติมได้",
    ],
    14: [
        "ตรวจแฟ้มโครงงานและแสดงหลักฐานของ Pipeline ทั้ง 4 ขั้นได้",
        "นำเสนอ Dashboard ข้อค้นพบ และข้อเสนอแนะพร้อมข้อจำกัดได้",
        "ตอบคำถามตามบทบาทของตนและตรวจย้อนกลับสู่ข้อมูลหรือ Notebook ได้",
    ],
    15: [
        "อธิบายความเชื่อมโยงของ Pipeline ด้วยหลักฐานจากงานเดิมได้",
        "ตรวจ Notebook และแฟ้มงานทีละรายการพร้อมระบุจุดที่ต้องทบทวนได้",
        "แสดงความรู้รายบุคคลตามสมรรถนะรายวิชาและสะท้อนการเรียนรู้ได้",
    ],
}
LEGACY_NOTES = {
    2: "เกณฑ์ชิ้นงานเดิมกำหนดการนำเข้าอย่างน้อย 3 รูปแบบ และชุดข้อมูลโครงงานอย่างน้อย 50 แถว; ตัวอย่าง CSV/Excel ในคาบนี้ใช้ฝึกอ่านโครงสร้างและไม่ต้องเพิ่มแถวหรือแหล่งข้อมูลให้ครบเกณฑ์ชิ้นงานนั้น",
    3: "เกณฑ์ Checklist เดิมกำหนดให้พบปัญหาอย่างน้อย 5 ใน 7 ประเภท; ขั้นฝึกในคาบนี้ตรวจเฉพาะรายการที่บทเรียนกำหนด และเก็บผลเป็นหลักฐานสำหรับตรวจ Checklist ของชิ้นงานเดิม",
    4: "เกณฑ์รายงานชิ้นงานเดิมกำหนดองค์ประกอบ 5 ส่วนและแนวทางจัดการทุกปัญหา; ตารางจำนวน/ร้อยละในคาบเป็นหลักฐานประกอบรายงาน ไม่เพิ่มรายงานแยก ส่วนรูบริกรายงาน 3 คะแนน ผ่านอย่างน้อย 2 คะแนน เป็นเกณฑ์ย่อยเดิม ไม่เพิ่มคะแนนเก็บนอกหมวดการปฏิบัติ",
    5: "เกณฑ์ชิ้นงานเดิมระบุข้อมูลไม่มี Missing/แถวซ้ำตกค้าง; ข้อมูลฝึกนี้เก็บค่าว่างอายุ/GPA ที่ไม่มีหลักฐานเพียงพอแทนการเดาค่า จึงตรวจเหตุผลและแนวทางจัดการค่าว่างตามบทเรียน โดยคงน้ำหนักคะแนนเดิม การเผยแพร่ใช้ clean_public.csv ที่มีเฉพาะจำนวนรวม ไม่กำหนดให้ทำ Masking ข้อมูลรายบุคคลเป็นงานฝึกเพิ่ม",
    6: "แผนภาพ Data Model ของกลุ่มเป็นชิ้นงานเดิมสำหรับตรวจแฟ้ม; ตารางฝึกในคาบใช้ตรวจคีย์ การเชื่อม และหน่วย ไม่กำหนด Lab หรือชิ้นงานโครงงานใหม่จากการฝึก",
    7: "เกณฑ์ชิ้นงานเดิมกำหนด KPI ของกลุ่มอย่างน้อย 3 ตัว; ตัวชี้วัดจากไฟล์ฝึกใช้ทำความเข้าใจสูตร หน่วย และการตรวจผล ไม่คิดคะแนนโครงงานเพิ่มจากตารางฝึก",
    9: "การวิเคราะห์เวลาของกลุ่มและตัวเลขคาดการณ์เป็นหลักฐานชิ้นงานเดิม; ค่าฐานจากสามรายการวันที่มีข้อมูลในคาบนี้เป็นตัวอย่างวิธีคำนวณ ไม่ยืนยันการคาดการณ์ทุกวันหรือความแม่นยำของข้อมูลอนาคต",
    10: "แผนภาพ Data Model และ KPI ของกลุ่มเป็นชิ้นงานเดิมจากสัปดาห์ที่ 6–7; ข้อมูลร้านเครื่องดื่มในสัปดาห์นี้ใช้ตรวจการถ่ายโอนทักษะและเก็บข้อมูลวิจัยในชั้นเรียน ส่วน Storyboard ของกลุ่มย้ายไปตรวจในสัปดาห์ที่ 11",
    11: "เกณฑ์ชิ้นงานกราฟเดิมกำหนดอย่างน้อย 3 ชนิด; บทเรียนนี้ฝึกกราฟแท่ง กราฟเส้น และกราฟกระจายด้วย Plotly เพื่อให้ตรวจความเหมาะสมของกราฟกับตัวแปรได้ การนำไปใช้กับข้อมูลโครงงานยังตรวจตาม Storyboard และเกณฑ์เดิม โดยไม่เพิ่มไลบรารีหรือคะแนนอีกหมวดหนึ่ง",
    12: "เกณฑ์ Dashboard โครงงานเดิมกำหนด 3 KPI กราฟอย่างน้อย 2 กราฟ ตัวกรองอย่างน้อย 1 ตัว และปรับปรุง UX อย่างน้อย 2 จุด; Dashboard ตัวอย่างในคาบใช้ยอดขายรวมและตัวเลือกข้อมูลเพื่อฝึกตรวจความตรงกัน ไม่ต้องเพิ่ม KPI หรือตัวกรองใหม่ให้ครบเกณฑ์โครงงาน",
    13: "เกณฑ์ชิ้นงานนำเสนอโครงงานเดิมกำหนดครบ 8 สไลด์และมี Action Titles; ตัวอย่างการเรียงเรื่องในคาบนี้มี 5 หน้าเพื่อฝึกเชื่อมคำถาม หลักฐาน และข้อเสนอแนะ การฝึก 5 หน้าไม่เปลี่ยนเกณฑ์ชิ้นงานโครงงาน 8 สไลด์",
}
TICK = chr(96)


def inline(value: str) -> str:
    return TICK + value.replace("|", r"\|").replace("\n", " ") + TICK


def bullet_list(values: list[str]) -> str:
    return "\n".join("- " + value for value in values)


def numbered(values: list[str]) -> str:
    return "\n".join(f"{i}. {value}" for i, value in enumerate(values, 1))


def section(text: str, number: int) -> str:
    match = re.search(
        rf"^## {number}\.[^\n]*\n(.*?)(?=^## {number + 1}\.|^# |\Z)",
        text, re.M | re.S,
    )
    return match.group(1).strip() if match else ""


def heading_body(text: str, heading: str) -> str:
    lines = text.splitlines()
    for i, line in enumerate(lines):
        if line.strip() == heading:
            body = []
            for following in lines[i + 1:]:
                if following.startswith("#"):
                    break
                body.append(following)
            return "\n".join(body).strip()
    return ""


def metadata(text: str) -> dict[str, str]:
    result = {}
    for line in text.split("## 1.", 1)[0].splitlines():
        if line.startswith("|"):
            cells = [cell.strip() for cell in line.strip("|").split("|")]
            if len(cells) == 2 and cells[0] not in {"รายการ", "---"}:
                result[cells[0]] = cells[1]
    return result


def method_names(spec: dict) -> list[str]:
    result = []
    for step in spec["steps"]:
        for node in ast.walk(ast.parse(step["code"])):
            if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute):
                name = node.func.attr + "()"
                if name not in result:
                    result.append(name)
    return result


def exports(spec: dict) -> list[str]:
    result = []
    for step in spec["steps"]:
        for node in ast.walk(ast.parse(step["code"])):
            if (isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute)
                    and node.func.attr in {"to_csv", "write_html"} and node.args
                    and isinstance(node.args[0], ast.Constant)
                    and isinstance(node.args[0].value, str)):
                if node.args[0].value not in result:
                    result.append(node.args[0].value)
    return result


def assessment_normal(original: str, week: int) -> str:
    old = section(original, 9)
    if not old:
        raise ValueError(f"W{week:02}: missing original assessment section")
    old = re.sub(r"\s*\(จุดประสงค์[^)]*\)", "", old)
    replacements = [
        ("แบบตรวจใบงาน", "แบบประเมินการปฏิบัติในคาบ"),
        ("ตรวจคำตอบในส่วน A", "ถามตอบและตรวจคำอธิบายในคาบ"),
        ("ตรวจคำตอบส่วน A", "ถามตอบและตรวจคำอธิบายในคาบ"),
        ("เกมจับคู่ / Exit ticket", "ถามตอบและตรวจความเข้าใจท้ายคาบ"),
        ("ตรวจคำตอบในใบงาน", "ตรวจคำตอบและการอธิบายในคาบ"),
        ("ตรวจการตอบคำถามในใบงาน", "ถามตอบและตรวจคำอธิบายในคาบ"),
        ("ตรวจการเขียน Insight ในใบงาน", "ตรวจข้อความ Insight จากการปฏิบัติในคาบ"),
        ("ใบงาน", "การปฏิบัติในคาบ"),
    ]
    for before, after in replacements:
        old = old.replace(before, after)
    if week == 5:
        old = old.replace(
            "ข้อมูลไม่มี Missing/แถวซ้ำตกค้าง",
            "ไม่มีแถวซ้ำตามเกณฑ์ และค่าว่างที่เหลือมีเหตุผลพร้อมแนวทางจัดการ",
        ).replace(
            "ตรวจการทำ Masking", "ตรวจข้อมูลสรุปใน clean_public.csv"
        ).replace(
            "ซ่อนข้อมูลส่วนบุคคลถูกต้อง",
            "มีเฉพาะข้อมูลสรุปและไม่เปิดข้อมูลระบุตัวบุคคล",
        )
    if week == 11:
        old = old.replace(
            "อธิบายความต่างของเครื่องมือได้",
            "อธิบายชนิดกราฟและเลือกให้ตรงกับตัวแปร/คำถามได้",
        )
    header = "| สิ่งที่ประเมิน | วิธีการ | เครื่องมือ | เกณฑ์ผ่าน |\n|---|---|---|---|"
    rows = [line for line in old.splitlines()
            if line.startswith("|") and "สิ่งที่ประเมิน" not in line and "---" not in line]
    classroom = [line for line in rows if not line.startswith("| โครงงานกลุ่ม")]
    project = [line for line in rows if line.startswith("| โครงงานกลุ่ม")]
    rubric_body = heading_body(original, "## เกณฑ์การให้คะแนนใบงาน")
    rubric_rows = [line for line in rubric_body.splitlines() if line.startswith("|")]
    if not rubric_rows:
        raise ValueError(f"W{week:02}: missing original ten-point rubric")
    rubric = "\n".join(rubric_rows).replace(
        "ประยุกต์กับข้อมูลกลุ่มและส่งหลักฐาน",
        "ประยุกต์กับข้อมูลกลุ่มและแสดงหลักฐานในคาบ",
    )
    text = (
        "ประเมินการปฏิบัติที่เกิดขึ้นในคาบ ไม่มี Lab แยก "
        "คงคะแนนดิบ 10 คะแนน แปลงเป็นคะแนนเก็บ 2.5 คะแนนด้วยสูตร "
        "คะแนนดิบ × 0.25 และใช้รูบริกเดิมต่อไปนี้ "
        "การทบทวนหรือให้ผลย้อนกลับไม่เพิ่มคะแนนอีกหมวดหนึ่ง\n\n"
        + rubric + "\n\n**วิธีประเมินและเกณฑ์เดิมสำหรับตรวจหลักฐาน**\n\n"
        + header + "\n" + "\n".join(classroom)
    )
    if project:
        text += "\n\n**เกณฑ์ชิ้นงานโครงงานเดิมสำหรับตรวจแฟ้ม**\n\n"
        text += header + "\n" + "\n".join(project)
    text += (
        "\n\n**แยกชิ้นงานเดิมออกจากตัวอย่างฝึกในคาบ**\n\n"
        + LEGACY_NOTES[week]
        + "\n\nผู้สอนใช้หลักฐานในคาบประกอบหมวดคะแนนเดิม "
        "เกณฑ์ชิ้นงานเดิมใช้กับแฟ้มและชุดข้อมูลของชิ้นงานนั้น "
        "ไม่ใช้จำนวนหรือขนาดของชิ้นงานเดิมเป็นข้อกำหนดให้เพิ่มตัวอย่างฝึก "
        "และไม่สร้างงานส่งแยกจากลำดับการสอนนี้"
    )
    return text


def assessment_special(week: int, spec: dict) -> str:
    if week == 8:
        return (
            "| สิ่งที่ประเมิน | วิธีการ/หลักฐาน | คะแนน |\n"
            "|---|---|---|\n"
            "| ความรู้รายบุคคล | คำตอบตามข้อสอบฉบับผู้เรียนที่ผู้สอนแจก | 4 |\n"
            "| การปฏิบัติรายบุคคล | Notebook สอบและคำอธิบายตามเกณฑ์ฉบับผู้สอน | 6 |\n"
            "| **กลางภาครวม** | บันทึกในหมวดกลางภาคครั้งเดียว | **10** |\n\n"
            "วันจันทร์ทบทวนด้วยแบบฝึกจำลอง 180 นาที ไม่เก็บคะแนน "
            "วันพฤหัสบดีสอบ 120 นาที (ความรู้ 25 นาที ปฏิบัติ 85 นาที) "
            "รูบริกปฏิบัติเดิมและเกณฑ์ตรวจละเอียดเก็บในชุดครู "
            "ไม่คัดลอกข้อสอบ แนวคำตอบ หรือคำสั่งเฉลยลงในแผนที่เผยแพร่ "
            "การซ่อมเสริมใช้ข้อมูลฝึกและ Notebook สัปดาห์เดิม"
        )
    if week == 14:
        rubric_slide = next(slide for slide in spec["slides"]
                            if slide["title"] == "เกณฑ์โครงงาน 20 คะแนน")
        rows = []
        for item in rubric_slide["items"]:
            match = re.fullmatch(r"(.+) (\d+(?:\.\d+)?) คะแนน", item)
            if not match:
                raise ValueError("Project rubric item lacks an explicit score")
            rows.append(f"| {match.group(1)} | {match.group(2)} |")
        return (
            "ใช้รูบริกตามบทเรียนสัปดาห์โครงงานเดียวกันทั้งสองวัน "
            "ตรวจหลักฐานกลุ่มร่วมกับคำอธิบายรายบุคคล\n\n"
            "| ด้านการประเมิน | คะแนนเต็ม |\n|---|---|\n"
            + "\n".join(rows)
            + "\n| **รวมโครงงาน** | **20** |\n\n"
            "นำเสนอกลุ่มละ 12 นาทีและตอบคำถาม 5 นาที "
            "กลุ่มชุดแรกนำเสนอวันจันทร์และกลุ่มที่เหลือนำเสนอวันพฤหัสบดี "
            "ใช้คะแนนโครงงาน 20 คะแนน ไม่คิดคะแนนการปฏิบัติในคาบเพิ่ม "
            "การตรวจแฟ้มและการสะท้อนผลไม่เป็นการประเมินซ้ำ"
        )
    return (
        "| ส่วนการสอบ | วิธีการ/หลักฐาน | คะแนน |\n|---|---|---|\n"
        "| ปรนัย 40 ข้อ | คำตอบรายบุคคลตามข้อสอบฉบับผู้เรียน | 10 |\n"
        "| อัตนัย 2 ข้อ (ข้อละ 7.5) | คำตอบรายบุคคลตามเกณฑ์ตรวจฉบับผู้สอน | 15 |\n"
        "| **ปลายภาครวม** | บันทึกในหมวดปลายภาคครั้งเดียว | **25** |\n\n"
        "วันพฤหัสบดีให้เวลาสอบเต็ม 120 นาที "
        "การทบทวนวันจันทร์และ Reflection หลังสอบไม่คิดคะแนนซ้ำ "
        "หมวดคะแนนรายวิชา: การปฏิบัติ 30 กลางภาค 10 โครงงาน 20 "
        "ปลายภาค 25 และคุณลักษณะ 15 รวม 100 คะแนน "
        "(ปรับจากกลางภาค 15 ปลายภาค 20 โดยย้าย 5 คะแนนจากกลางภาคไปปลายภาค) "
        "คุณลักษณะใช้หลักฐานต่อเนื่อง 3 ด้าน ด้านละ 5 คะแนน "
        "เก็บคะแนนรายบุคคล ข้อสอบ และแนวเฉลยจริงในชุดครู"
    )


def activity_table(rows: list[tuple[str, str, str, int | str]]) -> str:
    text = "| ขั้น | กิจกรรมผู้สอน | กิจกรรมผู้เรียน | เวลา |\n|---|---|---|---|"
    for stage, teacher, student, minutes in rows:
        duration = f"{minutes} นาที" if isinstance(minutes, int) else minutes
        text += f"\n| {stage} | {teacher} | {student} | {duration} |"
    total = sum(row[3] for row in rows if isinstance(row[3], int))
    return text + f"\n| **รวมเวลาคาบ** | | | **{total} นาที** |"


def normal_activities(spec: dict) -> str:
    monday = [
        ("เตรียมข้อมูลและเป้าหมาย", "แจกไฟล์ อธิบายคำถามและความหมายข้อมูล อัปโหลดไฟล์พร้อมผู้เรียน", "เปิด Colab อัปโหลดไฟล์ และตรวจชื่อไฟล์", 20),
        ("อธิบายแนวคิด", "อธิบายแนวคิดตามสไลด์และเตรียมศัพท์ของคำสั่ง", "ตอบคำถามและชี้ข้อมูลที่เกี่ยวข้อง", 40),
        ("เขียนและตรวจผล", "เขียนพร้อมกันทีละคำสั่ง รัน ตรวจผล และหยุดช่วยเมื่อพบข้อผิดพลาด", "พิมพ์ รัน ตรวจผล และอธิบายก่อนเริ่มขั้นถัดไป", 100),
        ("สรุปและบันทึก", "ตรวจความเข้าใจและหลักฐานจากขั้นของวันจันทร์", "อ่านผล ระบุหน่วย/ข้อจำกัด และบันทึก Notebook", 20),
    ]
    if spec.get("week") == 11:
        # Storyboard ย้ายจากสัปดาห์ที่ 10 มาเป็น 45 นาทีแรกของวันจันทร์
        monday = [
            ("ผู้ชมและ Storyboard", "ระบุผู้ชมและการตัดสินใจ ให้ผู้เรียนเขียนคำถามที่ข้อมูลตอบได้ และอธิบายเกณฑ์เลือกกราฟ", "ร่าง Storyboard หนึ่งหน้าบนกระดาษ ระบุ KPI หน่วย แหล่งข้อมูล และข้อจำกัด ให้เพื่อนตรวจเหตุผล", 45),
            ("เตรียมข้อมูลและเป้าหมาย", "แจกไฟล์ อธิบายความหมายข้อมูล อัปโหลดไฟล์พร้อมผู้เรียน", "เปิด Colab อัปโหลดไฟล์ และตรวจชื่อไฟล์", 15),
            ("อธิบายแนวคิด", "อธิบายส่วนประกอบของกราฟและเชื่อมโยงกับ Storyboard", "ชี้ตำแหน่งกราฟใน Storyboard ที่จะสร้างในคาบ", 20),
            ("เขียนและตรวจผล", "เขียนพร้อมกันทีละคำสั่ง รัน ตรวจผล และหยุดช่วยเมื่อพบข้อผิดพลาด", "พิมพ์ รัน ตรวจผล และอธิบายก่อนเริ่มขั้นถัดไป", 85),
            ("สรุปและบันทึก", "ตรวจว่ากราฟแท่งตอบคำถามใน Storyboard", "อ่านผล ระบุหน่วย/ข้อจำกัด และบันทึก Notebook", 15),
        ]
    tuesday = [
        ("ทบทวนและเตรียม Runtime", "ตรวจไฟล์และให้รันเซลล์พื้นฐานจากวันจันทร์ตามลำดับ", "อัปโหลดไฟล์หาก Runtime เริ่มใหม่ และตรวจตัวแปรที่ต้องใช้", 15),
        ("เขียนคำสั่งต่อ", "อธิบายและเขียนขั้นของวันพฤหัสบดีทีละคำสั่ง แล้วตรวจผลร่วมกัน", "พิมพ์ รัน และอธิบายผลทีละขั้น", 75),
        ("ตรวจหลักฐานและสรุป", "ตรวจผลตามจุดตรวจของบทเรียน ให้ผลย้อนกลับรายจุด", "อธิบายผล หน่วย ข้อจำกัด และบันทึกจุดที่ต้องทบทวน", 30),
    ]
    text = (
        "ลำดับร่วม: แจกไฟล์ → อัปโหลดเข้า Colab พร้อมกัน → "
        "อธิบายและเขียนหนึ่งคำสั่ง → รันและตรวจผล → "
        "อธิบายความหมายก่อนเริ่มคำสั่งถัดไป ใช้หนึ่งเซลล์ต่อขั้น "
        "และให้เวลาผู้เรียนแก้คำสั่งปัจจุบันก่อนดำเนินต่อ\n\n"
    )
    for day, label, rows in [(0, "วันจันทร์ 180 นาที", monday),
                             (1, "วันพฤหัสบดี 120 นาที", tuesday)]:
        text += "### " + label + "\n\n" + activity_table(rows) + "\n\n"
        text += "**ลำดับขั้นตามสไลด์และ Notebook**\n\n"
        text += "| ขั้น | หัวข้อและคำสั่ง | ผลที่ต้องตรวจ/อธิบาย |\n|---|---|---|\n"
        for i, step in enumerate(spec["steps"], 1):
            if step["day"] != day:
                continue
            code = step["code"]
            command = inline(code) if "\n" not in code and len(code) <= 150 else "คำสั่งตามเซลล์ขั้นนี้ใน Notebook"
            check = step.get("checkpoint") or step["interpretation"]
            check = check.replace("|", r"\|").replace("\n", " ")
            text += f"| {i} | {step['title']}: {command} | {check} |\n"
        text += "\n"
    text += (
        "**การช่วยผู้เรียนที่ตามไม่ทัน**: พักที่คำสั่งปัจจุบัน "
        "ตรวจไฟล์ ชื่อคอลัมน์ การรันเซลล์ก่อนหน้า และเครื่องหมายตามลำดับ "
        "ให้ผู้เรียนแก้และรันด้วยตนเอง ผู้เรียนที่พร้อมแล้วอ่านผลและเตรียมคำอธิบายระหว่างรอ"
    )
    return text


def week8_spec(spec_dir: Path) -> dict:
    """สัปดาห์ที่ 8 สร้างจาก week08.json (ทบทวนวันจันทร์ สอบวันพฤหัสบดี) จึงแปลงหน้าแนวคิดเป็นรูปแบบสัปดาห์ประเมิน"""
    data = json.loads((spec_dir / "week08.json").read_text())
    pages = data.get("intro", []) + data.get("concepts", []) + data.get("closing", [])
    return {"week": 8, "slides": [
        {"type": "content", "title": x["title"], "items": x["items"], "teachingDays": [x.get("day", 0)]}
        for x in pages
    ]}


def special_activities(week: int, spec: dict) -> str:
    schedules = {
        8: (
            [
                ("ภาพรวมและเตรียมไฟล์", "อธิบายขอบเขตการสอบและกติกาของแบบฝึกจำลอง", "อัปโหลด mock_orders.csv mock_items.csv และ THSarabun.ttf", 10),
                ("นำเข้าและสำรวจข้อมูล (ทบทวนสัปดาห์ที่ 1–3)", "อธิบายขั้นตอนที่ 1–6 ทีละคำสั่ง", "เขียน รัน และจดจำนวนแถว ชนิดข้อมูล และค่าสถิติ", 20),
                ("ตรวจคุณภาพข้อมูล (ทบทวนสัปดาห์ที่ 3–5)", "อธิบายขั้นตอนที่ 7–11", "นับค่าว่าง แถวซ้ำ และสร้างรายงานปัญหา", 20),
                ("จัดเตรียมข้อมูล (ทบทวนสัปดาห์ที่ 5)", "อธิบายขั้นตอนที่ 12–18 และกติกาของโจทย์", "ลบแถวซ้ำ เติมค่าว่าง ตัดค่าผิดปกติ ตรวจผล และบันทึกไฟล์", 25),
                ("พัก", "", "", 10),
                ("เชื่อมตาราง (ทบทวนสัปดาห์ที่ 6)", "อธิบายขั้นตอนที่ 19–23", "ตรวจคีย์ เชื่อมตาราง ตรวจรายการที่หาคู่ไม่พบ และคำนวณรายรับ", 25),
                ("ตัวชี้วัดและแผนภูมิ (ทบทวนสัปดาห์ที่ 7)", "อธิบายขั้นตอนที่ 24–31", "หาตัวชี้วัด สรุปตามหมวด จัดอันดับ และวาดแผนภูมิแท่ง", 40),
                ("ทบทวนความรู้และเตรียมสอบ", "สรุปความรู้ 3 หัวข้อ อภิปรายคำถามทบทวน และชี้แจงการสอบ", "ตอบคำถามทบทวนและบันทึก Notebook ลง Google Drive", 30),
            ],
            [
                ("เตรียมสอบ", "ตรวจรายชื่อ บัญชี Google และชี้แจงกติกา", "เข้าสู่ระบบและเตรียม Colab", 10),
                ("สอบความรู้", "ควบคุมการสอบปรนัย 20 ข้อ ห้ามเปิดเอกสาร", "ทำข้อสอบความรู้รายบุคคล", 25),
                ("สอบปฏิบัติ", "แจกไฟล์ข้อมูลสอบใน Google Classroom และควบคุมเวลา", "ทำ 4 ภารกิจบน Colab และส่งลิงก์ Notebook", 85),
            ],
        ),
        14: (
            [
                ("กำหนดการ", "ชี้แจงลำดับกลุ่มและกรอบเวลา", "ตรวจบทบาทและอุปกรณ์", 15),
                ("ตรวจแฟ้ม", "ตรวจข้อมูล Notebook Dashboard สไลด์ และบทบาททีละรายการ", "เปิดหลักฐานและตรวจสิทธิ์เข้าถึง", 20),
                ("ตรวจ Pipeline", "ถามหลักฐานของ 4 ขั้น", "ชี้ผลและอธิบายความเชื่อมโยง", 20),
                ("เกณฑ์การประเมิน", "อธิบายรูบริก 20 คะแนนตามสไลด์", "ตรวจหลักฐานของกลุ่มเทียบเกณฑ์", 15),
                ("ซ้อมนำเสนอ", "ให้ซ้อมลำดับเรื่องและเปิดหลักฐาน", "ซ้อมและจับเวลาตามบทบาท", 20),
                ("กลุ่มชุดแรก", "ควบคุมรอบนำเสนอ 12 นาทีและถาม 5 นาที", "นำเสนอ ตอบคำถาม และบันทึกข้อเสนอแนะ", 90),
            ],
            [
                ("เตรียมกลุ่มที่เหลือ", "ตรวจลำดับและเปิดแฟ้มก่อนถึงรอบ", "เตรียมงานและบทบาท", 10),
                ("นำเสนอและตอบคำถาม", "ใช้กรอบ 12+5 นาทีและรูบริกเดียวกับวันจันทร์", "แสดงหลักฐานและตอบตามส่วนงาน", 85),
                ("ตรวจแฟ้มฉบับส่ง", "ตรวจไฟล์ ลิงก์ และเวอร์ชันของชิ้นงาน", "แก้รายการที่ขาดตามเงื่อนไขส่งเดิม", 15),
                ("สะท้อนผล", "สรุปจุดเด่น ข้อจำกัด และบทบาทสมาชิก", "บันทึกสิ่งที่จะปรับปรุง", 10),
            ],
        ),
        15: (
            [
                ("ลำดับทบทวน", "อธิบายเป้าหมายและเลือกงานฝึกที่เผยแพร่ได้", "เปิดงานเดิมและระบุข้อสงสัย", 10),
                ("ทบทวน Pipeline", "พาตรวจความเชื่อมโยง 4 ขั้น", "ชี้หลักฐานและอธิบายผลของแต่ละขั้น", 50),
                ("ตัวอย่างคำอธิบาย", "เปิดผล อ่านหน่วย อธิบายเหตุผลทีละรายการ", "อธิบายตัวอย่างของตนพร้อมข้อจำกัด", 60),
                ("ตรวจสมุดงาน/แฟ้ม", "ตรวจไฟล์ ลำดับเซลล์ ตัวเลข และหลักฐานทีละรายการ", "รันส่วนที่จำเป็นและตรวจความครบถ้วน", 50),
                ("สรุปความพร้อม", "ชี้แจงขั้นตอนสอบโดยไม่เปิดข้อสอบจริง", "ระบุเรื่องที่จะทบทวนและเตรียมอุปกรณ์", 10),
            ],
            [
                ("คำชี้แจง", "แจกข้อสอบและชี้แจงก่อนเริ่มนับเวลา", "ตรวจชื่อ อุปกรณ์ และคำชี้แจง", "ก่อนเริ่มสอบ"),
                ("สอบปลายภาค", "ให้เวลาสอบเต็มและบันทึกหลักฐานการส่ง", "ตอบปรนัย 40 ข้อและอัตนัย 2 ข้อรายบุคคล", 120),
                ("Reflection", "รับการสะท้อนผลหลังสอบหรือภายหลังตามช่องทางที่กำหนด", "ระบุทักษะ หลักฐาน ข้อจำกัด และการนำไปใช้", "หลังสอบ/ส่งภายหลัง"),
            ],
        ),
    }
    text = "สัปดาห์ประเมินใช้กิจกรรมตามแผน ไม่เพิ่ม Lab หรือบังคับฝึกเขียนแทนการสอบ/โครงงาน\n\n"
    for day, label in [(0, "วันจันทร์ 180 นาที"), (1, "วันพฤหัสบดี 120 นาที")]:
        text += "### " + label + "\n\n" + activity_table(schedules[week][day]) + "\n\n"
        text += "**ลำดับเนื้อหาตามสไลด์**\n\n"
        for slide in spec["slides"]:
            if slide["teachingDays"] == [day]:
                text += "- **" + slide["title"] + "**: " + "; ".join(slide["items"]) + "\n"
        text += "\n"
    if week == 14:
        text += "ปรับช่วงเตรียมและตรวจแฟ้มภายในเวลา 180/120 นาทีตามจำนวนกลุ่มจริง โดยคงกรอบนำเสนอ 12 นาทีและตอบคำถาม 5 นาทีทุกกลุ่ม ไม่กำหนดจำนวนกลุ่มล่วงหน้า\n"
    if week == 15:
        text += "การสะท้อนผลไม่ลดเวลาสอบ 120 นาที และไม่อภิปรายหรือเผยแพร่คำตอบข้อสอบจริง\n"
    return text.strip()


def render_plan(week: int, spec: dict, original: str) -> str:
    meta = metadata(original)
    normal = week in NORMAL_WEEKS
    goals = spec["goals"] if normal else SPECIAL_GOALS[week]
    codes = sorted(set(re.findall(r"DVA-\d+", section(original, 2))))
    if not codes and week == 14:
        codes = sorted(set(re.findall(r"DVA-\d+", original)))
    code_text = ", ".join(codes) if codes else "รหัสติดตามภายในตามแผนของหน่วยที่นำมาทบทวนและประเมิน"
    unit = meta.get("ชื่อหน่วยการเรียนรู้", {
        8: "การประเมินกลางภาคและการซ่อมเสริม",
        14: "โครงงานบูรณาการและการนำเสนอ",
        15: "การประเมินปลายภาคและสรุปการเรียนรู้",
    }.get(week, TOPICS[week]))
    libraries = "pandas และ Plotly" if week in (11, 12) else "pandas"
    outcomes = "ผู้เรียนสามารถ" + "; ".join(goals) + " โดยใช้หลักฐานตรวจสอบผลและอธิบายข้อจำกัดได้"
    standard = (
        f"**2.1 การเชื่อมโยงสมรรถนะ**: {code_text} "
        "เป็นรหัสติดตามภายในรายวิชา ไม่ใช่รหัสมาตรฐานอาชีพทางการ\n\n"
        "1. **เกณฑ์การปฏิบัติงาน**: ปฏิบัติตามเป้าหมายของบทเรียน ตรวจผลและอธิบายเหตุผลด้วยตนเอง ใช้เกณฑ์ประเมินในส่วนที่ 9\n"
        "2. **วิธีประเมิน**: สังเกตการปฏิบัติ ตรวจหลักฐาน และถามตอบรายบุคคลตามกิจกรรมของสัปดาห์\n"
        "3. **หลักฐานการปฏิบัติงาน**: Notebook ผลจากคำสั่ง และชิ้นงานหรือคำตอบที่ระบุในส่วนที่ 8\n"
        "4. **หลักฐานความรู้**: คำอธิบายความหมาย วิธีตรวจผล หน่วย และข้อจำกัด\n\n"
        "**2.2 การเชื่อมโยงกลุ่มอาชีพ**: งานวิเคราะห์ข้อมูลที่ต้องตรวจที่มา "
        "จัดเตรียมและสรุปผลให้ตรวจย้อนกลับได้ และสื่อสารหลักฐานเพื่อประกอบการตัดสินใจ"
    )
    competencies = numbered(goals + ["ตรวจผลและอธิบายเหตุผลจากหลักฐานด้วยตนเองได้"])
    objectives = numbered(goals + [
        "ปฏิบัติตามลำดับกิจกรรมและตรวจความครบถ้วนของงานได้",
        "อธิบายผลด้วยหน่วยหรือบริบท พร้อมระบุข้อจำกัดได้",
        "บันทึกหลักฐานและจุดที่ต้องทบทวนไว้สำหรับตรวจความก้าวหน้าได้",
        "แสดงความรับผิดชอบ ความรอบคอบ และการช่วยเหลือกันตามข้อตกลงชั้นเรียน",
    ])
    if normal:
        concepts = [
            "**" + concept["title"] + "**: " + "; ".join(concept["items"])
            for concept in spec["concepts"]
        ]
        content = bullet_list(concepts) + "\n\n"
        content += "**คำสั่ง/เครื่องมือที่ใช้**: " + ", ".join(inline(name) for name in method_names(spec))
        content += f"\n\nใช้ {libraries} และขั้นตามบทเรียนนี้ ไม่เพิ่มไลบรารีเพื่อทดแทนคำสั่งที่มีอยู่"
        activities = normal_activities(spec)
        media = [
            f"สไลด์บทเรียนสัปดาห์ที่ {week} แยกวันจันทร์และวันพฤหัสบดี",
            f"Notebook ฝึกพิมพ์ {inline(f'W{week:02}.ipynb')} และ Notebook ตัวอย่างฉบับบทเรียนปัจจุบัน",
            "ไฟล์ข้อมูล: " + ", ".join(inline(name) for name in spec["files"]),
            "พจนานุกรมข้อมูลในโฟลเดอร์ชุดข้อมูล และ Google Colab พร้อมบัญชี Google",
            f"คู่มือ {inline(f'สำหรับครู/W{week:02}_ลำดับฝึกเขียน.md')} และแนวทางสอนทีละคำสั่ง",
        ]
        evidence = [
            "Notebook ที่ผู้เรียนเขียนและรันในคาบ พร้อมผลของคำสั่งตามลำดับ",
            "คำอธิบายผล หน่วย เหตุผล และข้อจำกัดที่ผู้สอนตรวจระหว่างเรียน",
            "บันทึกข้อผิดพลาด การแก้ไข และจุดที่ต้องทบทวน",
            "หลักฐานชิ้นงานเดิมที่เกี่ยวข้องเมื่อใช้ตรวจแฟ้ม โดยไม่เพิ่มงาน Lab แยก",
        ]
        output_files = exports(spec)
        if output_files:
            evidence.append("ไฟล์จากการปฏิบัติในคาบ: " + ", ".join(inline(name) for name in output_files))
        assessment = assessment_normal(original, week)
    else:
        content = bullet_list([
            slide["title"] + ": " + "; ".join(slide["items"])
            for slide in spec["slides"] if slide["type"] == "content"
        ])
        activities = special_activities(week, spec)
        media = [
            f"สไลด์แนวทางกิจกรรมสัปดาห์ที่ {week} แยกวันจันทร์และวันพฤหัสบดี",
            "แนวทางสอนทีละคำสั่งและภาพรวมการสอน 15 สัปดาห์",
        ]
        if week == 8:
            media += [
                "Notebook ฝึกพิมพ์ W08 สำหรับทบทวนก่อนสอบ",
                "ไฟล์ฝึก mock_orders.csv และ mock_items.csv",
                "ข้อสอบฉบับผู้เรียนและไฟล์สอบที่ผู้สอนแจกในคาบ ไม่แนบลิงก์ข้อสอบสาธารณะ",
            ]
            evidence = [
                "คำตอบส่วนความรู้และ Notebook สอบกลางภาครายบุคคล",
                "คำอธิบายจากงานฝึกเดิมและบันทึกความก้าวหน้าหลังซ่อมเสริม แยกจากคะแนนสอบ",
            ]
        elif week == 14:
            media += [
                "ข้อมูลโครงงานที่เผยแพร่ได้ พร้อมที่มาและคำอธิบาย",
                "Notebook, Dashboard, สไลด์ และบันทึกบทบาทของกลุ่ม",
                "แบบประเมินโครงงาน 20 คะแนนและเครื่องจับเวลา",
            ]
            evidence = [
                "แฟ้มโครงงาน: ข้อมูลที่เผยแพร่ได้ Notebook Dashboard สไลด์ และบันทึกบทบาท",
                "หลักฐาน Pipeline ทั้ง 4 ขั้นและคำตอบรายบุคคลระหว่างการนำเสนอ",
                "บันทึกผลตามรูบริกและข้อเสนอแนะหลังการนำเสนอ",
            ]
        else:
            media += [
                "Notebook และแฟ้มงานเดิมสำหรับทบทวนและตรวจทีละรายการ",
                "ข้อสอบฉบับผู้เรียนที่ผู้สอนแจกตามระเบียบการสอบ ไม่แนบลิงก์ข้อสอบสาธารณะ",
                "แบบสะท้อนการเรียนรู้หลังสอบและแบบตรวจหลักฐานสำหรับผู้สอน",
            ]
            evidence = [
                "หลักฐานการตรวจแฟ้มและคำอธิบายจากงานเดิมในวันจันทร์",
                "คำตอบปรนัยและอัตนัยสอบปลายภาครายบุคคล",
                "Reflection หลังสอบหรือส่งภายหลัง โดยไม่คิดคะแนนซ้ำ",
            ]
        assessment = assessment_special(week, spec)
    after = (
        "10.1 ผลการจัดการเรียนรู้ที่เกิดขึ้นกับผู้เรียน ..........................................................\n\n"
        "10.2 ปัญหาและอุปสรรค ..........................................................\n\n"
        "10.3 การแก้ไขและผลที่เกิดขึ้น ..........................................................\n\n"
        "10.4 แนวทางปรับปรุงในการสอนครั้งถัดไป .........................................................."
    )
    bodies = [
        outcomes, standard, competencies, objectives, content, activities,
        numbered(media), numbered(evidence), assessment, after,
    ]
    text = (
        "> ฉบับพร้อมสอน: ใช้ไฟล์ข้อมูลและบทเรียนฉบับปัจจุบัน "
        "รหัส DVA เป็นรหัสติดตามภายใน "
        "การประเมินใช้หมวดคะแนนเดิม และไม่มี Lab แยกสำหรับการสอนปกติ\n\n"
        f"# แผนการจัดการเรียนรู้ สัปดาห์ที่ {week}\n\n"
        "| รายการ | รายละเอียด |\n|---|---|\n"
        "| รหัสวิชา / ชื่อวิชา | 31901-2012 การวิเคราะห์และนำเสนอข้อมูล |\n"
        "| ระดับชั้น | ประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.) ชั้นปีที่ 2 สาขาวิชาเทคโนโลยีสารสนเทศ |\n"
        f"| สอนครั้งที่ | {week} (สัปดาห์ที่ {week}) |\n"
        f"| ชื่อหน่วยการเรียนรู้ | {unit} |\n"
        f"| ชื่อเรื่อง/งาน | {TOPICS[week]} |\n"
        "| เวลา | รวม 5 ชั่วโมง (300 นาที): วันจันทร์ 180 นาที และวันพฤหัสบดี 120 นาที |\n"
    )
    if normal:
        text += "| สัดส่วนรายวิชา | ทฤษฎี 1 ชั่วโมง และปฏิบัติ 4 ชั่วโมง |\n"
    text += "\n"
    for number, (name, body) in enumerate(zip(SECTION_NAMES, bodies), 1):
        text += f"## {number}. {name}\n\n{body.strip()}\n\n"
    return text.rstrip() + "\n"


def validate_plan(text: str, week: int) -> None:
    found = [int(value) for value in re.findall(r"^## (\d+)\.", text, re.M)]
    if found != list(range(1, 11)):
        raise ValueError(f"W{week:02}: section sequence is {found}")
    time = metadata(text).get("เวลา", "")
    if "180 นาที" not in time or "120 นาที" not in time:
        raise ValueError(f"W{week:02}: missing 180/120 minute schedule")
    if re.search(r"\b(?:for|def)\s+\w+|Matplotlib|Challenge", text):
        raise ValueError(f"W{week:02}: outdated content leaked into plan")
    for day, required in [("วันจันทร์", 180), ("วันพฤหัสบดี", 120)]:
        daily = text.split(f"### {day}", 1)[1].split("**ลำดับ", 1)[0]
        durations = [int(value) for value in re.findall(r"\| (\d+) นาที \|", daily)]
        if sum(durations) != required:
            raise ValueError(f"W{week:02}: {day} totals {sum(durations)}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--backup", type=Path)
    parser.add_argument("--check", action="store_true", help="Check current files without writing")
    args = parser.parse_args()
    root = args.root.resolve()
    backup = args.backup or root / BACKUP_NAME
    ready = root / READY_NAME
    plan_dir = ready / "แผนรายสัปดาห์"
    spec_dir = root / "dva-slides/lesson-specs"
    week_one = next(plan_dir.glob("สัปดาห์ที่01_*.md"))
    week_one_before = hashlib.sha256(week_one.read_bytes()).hexdigest()
    special = {item["week"]: item for item in json.loads((spec_dir / "special-weeks.json").read_text())}
    expected = {}
    with zipfile.ZipFile(backup) as archive:
        for week in range(2, 16):
            if week in HANDWRITTEN_WEEKS:
                continue
            entry = next(name for name in archive.namelist()
                         if name.startswith(READY_NAME + "/แผนรายสัปดาห์/")
                         and f"/สัปดาห์ที่{week:02}_" in name and name.endswith(".md"))
            original = archive.read(entry).decode("utf-8-sig")
            spec = special[week] if week in special else week8_spec(spec_dir) if week == 8 else json.loads(
                (spec_dir / f"week{week:02}.json").read_text())
            if week in NORMAL_WEEKS:
                for filename in spec["files"]:
                    if not (ready / "ชุดข้อมูล" / filename).is_file():
                        raise FileNotFoundError(filename)
            plan = root / entry
            result = render_plan(week, spec, original)
            validate_plan(result, week)
            expected[plan] = result
    # แผนที่เขียนแยก: คัดลอกต้นฉบับจากโฟลเดอร์วิจัยแทนการสร้างจากไฟล์สำรอง
    import research_plan
    for week in HANDWRITTEN_WEEKS:
        source = root / "วิจัยในชั้นเรียน_Modeling_สัปดาห์10" / research_plan.SOURCE_FILENAME
        for stale in plan_dir.glob(f"สัปดาห์ที่{week:02}_*.md"):
            if stale.name != research_plan.PLAN_FILENAME and not args.check:
                stale.unlink()
        expected[plan_dir / research_plan.PLAN_FILENAME] = source.read_text(encoding="utf-8")
    # Validate every result before modifying any plan.
    for plan, result in expected.items():
        if args.check:
            if plan.read_text() != result:
                raise ValueError(f"Out of sync: {plan.name}")
        else:
            plan.write_text(result)
    if hashlib.sha256(week_one.read_bytes()).hexdigest() != week_one_before:
        raise ValueError("Week one changed")
    for week in range(1, 16):
        plan = next(plan_dir.glob(f"สัปดาห์ที่{week:02}_*.md"))
        time = metadata(plan.read_text()).get("เวลา", "")
        if "180 นาที" not in time or "120 นาที" not in time:
            raise ValueError(f"W{week:02}: cannot verify five teaching hours")
    action = "ตรวจ" if args.check else "ปรับ"
    print(f"{action}ครบ 14 แผน: ส่วนที่ 1–10 ครบ; จันทร์ 180 + พฤหัสบดี 120 นาที")
    print("รวมทั้ง 15 สัปดาห์ 75 ชั่วโมง; สัปดาห์ที่ 1 ไม่เปลี่ยน; คะแนนและเกณฑ์เดิมแยกจากตัวอย่างฝึก")


if __name__ == "__main__":
    main()
