package com.offlineresume.pro

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.DashPathEffect
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import java.io.ByteArrayOutputStream
import kotlin.math.max
import kotlin.math.min

object NativePdfGenerator {
    private const val A4_W = 595
    private const val A4_H = 842
    private const val MARGIN_X = 34f
    private const val MARGIN_TOP = 32f
    private const val MARGIN_BOTTOM = 38f

    fun generate(data: ResumeModel): ByteArray {
        val doc = PdfDocument()
        val accentColor = parseHexColor(data.accentColorHex, 0xFF1B365D.toInt())
        val accentSoft = tintColor(accentColor, 0.92f)
        val accentMid = tintColor(accentColor, 0.75f)
        val textDark = 0xFF1F242B.toInt()
        val textMuted = 0xFF525D6A.toInt()
        val borderLight = 0xFFD5DCE4.toInt()

        val photoBmp = if (data.showPhoto) {
            ResumeModel.decodeBase64(data.photoBase64)?.let {
                BitmapFactory.decodeByteArray(it, 0, it.size)
            }
        } else {
            null
        }
        val sigBmp = ResumeModel.decodeBase64(data.signatureBase64)?.let {
            BitmapFactory.decodeByteArray(it, 0, it.size)
        }

        try {
            if (data.templateStyle == "twoColumnSidebar") {
                renderTwoColumn(
                    doc = doc,
                    data = data,
                    accent = accentColor,
                    accentSoft = accentSoft,
                    accentMid = accentMid,
                    textDark = textDark,
                    textMuted = textMuted,
                    borderLight = borderLight,
                    photoBmp = photoBmp,
                    sigBmp = sigBmp,
                )
            } else {
                renderSingleColumn(
                    doc = doc,
                    data = data,
                    accent = accentColor,
                    accentSoft = accentSoft,
                    accentMid = accentMid,
                    textDark = textDark,
                    textMuted = textMuted,
                    borderLight = borderLight,
                    photoBmp = photoBmp,
                    sigBmp = sigBmp,
                )
            }

            val out = ByteArrayOutputStream()
            doc.writeTo(out)
            return out.toByteArray()
        } finally {
            doc.close()
            photoBmp?.recycle()
            sigBmp?.recycle()
        }
    }

    private fun renderSingleColumn(
        doc: PdfDocument,
        data: ResumeModel,
        accent: Int,
        accentSoft: Int,
        accentMid: Int,
        textDark: Int,
        textMuted: Int,
        borderLight: Int,
        photoBmp: Bitmap?,
        sigBmp: Bitmap?,
    ) {
        val style = data.templateStyle
        val headingFamily = if (data.useSerifFont) Typeface.SERIF else Typeface.SANS_SERIF
        val bodyFamily = Typeface.SANS_SERIF
        val contentW = A4_W - MARGIN_X * 2

        val writer = PageCursor(doc, A4_W, A4_H, MARGIN_BOTTOM) { canvas, pageNum ->
            if (style == "modernCorporate") {
                val barPaint = Paint().apply { color = accent }
                canvas.drawRect(0f, 0f, A4_W.toFloat(), 8f, barPaint)
            } else if (style == "classicFormal" || style == "comprehensiveBio") {
                val borderPaint = Paint().apply {
                    color = borderLight
                    this.style = Paint.Style.STROKE
                    strokeWidth = 0.8f
                }
                canvas.drawRect(22f, 20f, A4_W - 22f, A4_H - 22f, borderPaint)
            }
            val footerPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = textMuted
                textSize = 8f
                typeface = Typeface.create(bodyFamily, Typeface.NORMAL)
            }
            val nameFooter = data.fullName.trim().ifEmpty { "Resume" }
            canvas.drawText(nameFooter, MARGIN_X, A4_H - 18f, footerPaint)
            val pageStr = "Page $pageNum"
            val pw = footerPaint.measureText(pageStr)
            canvas.drawText(pageStr, A4_W - MARGIN_X - pw, A4_H - 18f, footerPaint)
        }

        writer.startNewPage(MARGIN_TOP)

        // Header block
        val photoW = 76f
        val photoH = 94f
        val textMaxW = if (data.showPhoto) contentW - photoW - 16f else contentW

        val headerBlocks = mutableListOf<Pair<StaticLayout, Float>>()
        if (style == "classicFormal" || style == "comprehensiveBio") {
            val tagLayout = staticLayout(
                if (style == "comprehensiveBio") "CURRICULUM VITAE" else "RESUME",
                textMaxW,
                9f,
                accent,
                Typeface.create(bodyFamily, Typeface.BOLD),
            )
            headerBlocks.add(tagLayout to 3f)
        }

        val nameLayout = staticLayout(
            data.fullName.trim().ifEmpty { "Candidate Name" },
            textMaxW,
            if (style == "minimalistLeader") 21f else 19.5f,
            accent,
            Typeface.create(headingFamily, Typeface.BOLD),
        )
        headerBlocks.add(nameLayout to 3f)

        if (data.postAppliedFor.trim().isNotEmpty()) {
            headerBlocks.add(
                staticLayout(
                    "Application for the Post of: ${data.postAppliedFor.trim()}",
                    textMaxW,
                    10.5f,
                    textDark,
                    Typeface.create(bodyFamily, Typeface.BOLD),
                ) to 2f,
            )
        }
        if (data.tagline.trim().isNotEmpty()) {
            headerBlocks.add(
                staticLayout(
                    data.tagline.trim(),
                    textMaxW,
                    9f,
                    textMuted,
                    Typeface.create(bodyFamily, Typeface.ITALIC),
                ) to 4f,
            )
        }
        val contacts = listOfNotNull(
            data.phone.trim().takeIf { it.isNotEmpty() }?.let { "Ph: $it" },
            data.email.trim().takeIf { it.isNotEmpty() },
            data.cityState.trim().takeIf { it.isNotEmpty() },
            data.linkedInOrWebsite.trim().takeIf { it.isNotEmpty() },
        )
        if (contacts.isNotEmpty()) {
            headerBlocks.add(
                staticLayout(
                    contacts.joinToString("  |  "),
                    textMaxW,
                    8.8f,
                    textDark,
                    Typeface.create(bodyFamily, Typeface.NORMAL),
                ) to 2f,
            )
        }
        if (data.fullAddress.trim().isNotEmpty()) {
            headerBlocks.add(
                staticLayout(
                    "Address: ${data.fullAddress.trim()}",
                    textMaxW,
                    8.5f,
                    textMuted,
                    Typeface.create(bodyFamily, Typeface.NORMAL),
                ) to 2f,
            )
        }

        val textTotalH = headerBlocks.sumOf { (it.first.height + it.second).toDouble() }.toFloat()
        val headerContentH = max(textTotalH, if (data.showPhoto) photoH else 0f)
        val isBoxedHeader = style == "academicExecutive" || style == "corporateAccent"
        val pad = if (isBoxedHeader) 10f else 0f
        val headerTop = writer.y

        if (isBoxedHeader) {
            val bg = Paint().apply { color = accentSoft }
            writer.canvas.drawRect(MARGIN_X, headerTop, MARGIN_X + contentW, headerTop + headerContentH + pad * 2, bg)
            val leftBar = Paint().apply { color = accent }
            writer.canvas.drawRect(MARGIN_X, headerTop, MARGIN_X + 3.5f, headerTop + headerContentH + pad * 2, leftBar)
        }

        var ty = headerTop + pad
        for ((layout, gap) in headerBlocks) {
            drawLayout(writer.canvas, layout, MARGIN_X + pad, ty)
            ty += layout.height + gap
        }

        if (data.showPhoto) {
            val px = MARGIN_X + contentW - pad - photoW
            val py = headerTop + pad
            drawPhotoFrame(
                canvas = writer.canvas,
                rect = RectF(px, py, px + photoW, py + photoH),
                photo = photoBmp,
                shape = data.photoShape,
                borderColor = accent,
                placeholderBg = accentSoft,
                placeholderText = textMuted,
            )
        }

        val headerBottom = headerTop + headerContentH + pad * 2 + (if (isBoxedHeader) 0f else 8f)
        val rulePaint = Paint().apply {
            color = if (isBoxedHeader) accentMid else accent
            strokeWidth = if (style == "minimalistLeader" || isBoxedHeader) 1.0f else 1.8f
        }
        writer.canvas.drawLine(MARGIN_X, headerBottom, MARGIN_X + contentW, headerBottom, rulePaint)
        writer.y = headerBottom + 10f

        // Focus badge
        if (data.subjectsOrDomainFocus.trim().isNotEmpty()) {
            val focusLayout = staticLayout(
                data.subjectsOrDomainFocus.trim(),
                contentW - 18f,
                8.8f,
                accent,
                Typeface.create(bodyFamily, Typeface.BOLD),
            )
            val boxH = focusLayout.height + 10f
            writer.ensureSpace(boxH + 8f)
            val bg = Paint().apply { color = accentSoft }
            val bd = Paint().apply {
                color = accentMid
                this.style = Paint.Style.STROKE
                strokeWidth = 0.7f
            }
            val r = RectF(MARGIN_X, writer.y, MARGIN_X + contentW, writer.y + boxH)
            writer.canvas.drawRoundRect(r, 3f, 3f, bg)
            writer.canvas.drawRoundRect(r, 3f, 3f, bd)
            drawLayout(writer.canvas, focusLayout, MARGIN_X + 9f, writer.y + 5f)
            writer.y += boxH + 10f
        }

        // Objective / Executive Summary
        if (data.careerObjective.trim().isNotEmpty()) {
            val title = if (style in setOf("modernCorporate", "minimalistLeader", "corporateAccent")) {
                "EXECUTIVE SUMMARY"
            } else {
                "CAREER OBJECTIVE & PROFILE"
            }
            drawSectionHeader(writer, title, MARGIN_X, contentW, accent, accentSoft, accentMid, style, headingFamily, bodyFamily)
            val objW = if (style == "modernCorporate") contentW - 12f else contentW
            val objLayout = staticLayout(
                data.careerObjective.trim(),
                objW,
                9.3f,
                textDark,
                Typeface.create(bodyFamily, Typeface.NORMAL),
            )
            writer.ensureSpace(objLayout.height + 6f)
            if (style == "modernCorporate") {
                val lp = Paint().apply { color = accent; strokeWidth = 2.2f }
                writer.canvas.drawLine(MARGIN_X + 2f, writer.y, MARGIN_X + 2f, writer.y + objLayout.height, lp)
                drawLayout(writer.canvas, objLayout, MARGIN_X + 10f, writer.y)
            } else {
                drawLayout(writer.canvas, objLayout, MARGIN_X, writer.y)
            }
            writer.y += objLayout.height + 10f
        }

        // Experience
        if (data.experiences.isNotEmpty()) {
            drawSectionHeader(writer, "PROFESSIONAL EXPERIENCE", MARGIN_X, contentW, accent, accentSoft, accentMid, style, headingFamily, bodyFamily)
            for (exp in data.experiences) {
                drawExperienceItem(writer, exp, MARGIN_X, contentW, accent, textDark, textMuted, bodyFamily)
            }
        }

        // Education
        if (data.education.isNotEmpty()) {
            drawSectionHeader(writer, "ACADEMIC & PROFESSIONAL QUALIFICATIONS", MARGIN_X, contentW, accent, accentSoft, accentMid, style, headingFamily, bodyFamily)
            if (style in setOf("classicFormal", "educatorTable", "comprehensiveBio", "academicExecutive")) {
                drawEducationTable(writer, data.education, MARGIN_X, contentW, accent, borderLight, textDark, bodyFamily)
            } else {
                for (edu in data.education) {
                    drawEducationRow(writer, edu, MARGIN_X, contentW, accent, textDark, textMuted, bodyFamily)
                }
            }
            writer.y += 8f
        }

        // Skills
        if (data.skills.isNotEmpty()) {
            drawSectionHeader(writer, "CORE COMPETENCIES & SKILLS", MARGIN_X, contentW, accent, accentSoft, accentMid, style, headingFamily, bodyFamily)
            if (style == "modernCorporate" || style == "corporateAccent") {
                drawSkillChips(writer, data.skills, MARGIN_X, contentW, accent, accentSoft, accentMid, bodyFamily)
            } else {
                drawTwoColumnBullets(writer, data.skills, MARGIN_X, contentW, accent, textDark, bodyFamily)
            }
            writer.y += 8f
        }

        // Achievements
        if (data.achievements.isNotEmpty()) {
            drawSectionHeader(writer, "KEY ACHIEVEMENTS & AWARDS", MARGIN_X, contentW, accent, accentSoft, accentMid, style, headingFamily, bodyFamily)
            for (a in data.achievements) {
                drawBulletLine(writer, a, MARGIN_X, contentW, accent, textDark, bodyFamily)
            }
            writer.y += 6f
        }

        // Certifications
        if (data.certifications.isNotEmpty()) {
            drawSectionHeader(writer, "CERTIFICATIONS & WORKSHOPS", MARGIN_X, contentW, accent, accentSoft, accentMid, style, headingFamily, bodyFamily)
            for (c in data.certifications) {
                drawBulletLine(writer, c, MARGIN_X, contentW, accent, textDark, bodyFamily)
            }
            writer.y += 6f
        }

        // Personal Details Table
        if (data.personalDetails.showPersonalDetails && data.personalDetails.hasAnyField) {
            drawSectionHeader(writer, "PERSONAL DETAILS", MARGIN_X, contentW, accent, accentSoft, accentMid, style, headingFamily, bodyFamily)
            drawPersonalDetailsTable(writer, data.personalDetails, MARGIN_X, contentW, accentSoft, borderLight, textDark, bodyFamily)
            writer.y += 8f
        }

        // Atomic Declaration + Date + Place + Signature
        if (data.showDeclaration || data.showDateAndPlace) {
            drawSignOffBlock(writer, data, MARGIN_X, contentW, accent, borderLight, textDark, textMuted, sigBmp, bodyFamily)
        }

        writer.finish()
    }

    private fun renderTwoColumn(
        doc: PdfDocument,
        data: ResumeModel,
        accent: Int,
        accentSoft: Int,
        accentMid: Int,
        textDark: Int,
        textMuted: Int,
        borderLight: Int,
        photoBmp: Bitmap?,
        sigBmp: Bitmap?,
    ) {
        val sidebarW = 176f
        val mainX = sidebarW + 20f
        val mainW = A4_W - mainX - 24f
        val bodyFamily = Typeface.SANS_SERIF

        val writer = PageCursor(doc, A4_W, A4_H, 28f) { canvas, pageNum ->
            val bg = Paint().apply { color = accent }
            canvas.drawRect(0f, 0f, sidebarW, A4_H.toFloat(), bg)
            val footerPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = textMuted
                textSize = 8f
            }
            canvas.drawText("Page $pageNum", A4_W - 56f, A4_H - 14f, footerPaint)
        }

        writer.startNewPage(26f)

        // Draw left sidebar content on Page 1
        var sy = 26f
        val sPad = 16f
        val sInnerW = sidebarW - sPad * 2
        val white = Color.WHITE
        val mutedWhite = 0xFFDDE5EE.toInt()

        if (data.showPhoto) {
            val pw = 92f
            val ph = 112f
            val px = (sidebarW - pw) / 2f
            drawPhotoFrame(
                canvas = writer.canvas,
                rect = RectF(px, sy, px + pw, sy + ph),
                photo = photoBmp,
                shape = data.photoShape,
                borderColor = white,
                placeholderBg = tintColor(accent, 0.15f),
                placeholderText = white,
            )
            sy += (if (data.photoShape == "circle") pw else ph) + 14f
        }

        fun drawSideHeading(title: String) {
            val l = staticLayout(title, sInnerW, 9f, white, Typeface.create(bodyFamily, Typeface.BOLD))
            drawLayout(writer.canvas, l, sPad, sy)
            sy += l.height + 3f
            val p = Paint().apply { color = white; strokeWidth = 0.8f }
            writer.canvas.drawLine(sPad, sy, sPad + sInnerW, sy, p)
            sy += 6f
        }

        fun drawSideText(text: String) {
            if (sy > A4_H - 30f) return
            val l = staticLayout(text, sInnerW, 8.2f, mutedWhite, Typeface.create(bodyFamily, Typeface.NORMAL))
            drawLayout(writer.canvas, l, sPad, sy)
            sy += l.height + 4f
        }

        drawSideHeading("CONTACT")
        if (data.phone.trim().isNotEmpty()) drawSideText("Ph: ${data.phone.trim()}")
        if (data.email.trim().isNotEmpty()) drawSideText(data.email.trim())
        if (data.cityState.trim().isNotEmpty()) drawSideText(data.cityState.trim())
        if (data.fullAddress.trim().isNotEmpty()) drawSideText(data.fullAddress.trim())
        if (data.linkedInOrWebsite.trim().isNotEmpty()) drawSideText(data.linkedInOrWebsite.trim())

        if (data.skills.isNotEmpty()) {
            sy += 8f
            drawSideHeading("KEY SKILLS")
            for (s in data.skills) drawSideText("• $s")
        }

        if (data.certifications.isNotEmpty()) {
            sy += 8f
            drawSideHeading("CERTIFICATIONS")
            for (c in data.certifications) drawSideText("• $c")
        }

        if (data.personalDetails.showPersonalDetails && data.personalDetails.hasAnyField) {
            sy += 8f
            drawSideHeading("PERSONAL")
            if (data.personalDetails.dateOfBirth.isNotBlank()) drawSideText("DOB: ${data.personalDetails.dateOfBirth}")
            if (data.personalDetails.languagesKnown.isNotBlank()) drawSideText("Languages: ${data.personalDetails.languagesKnown}")
            if (data.personalDetails.nationality.isNotBlank()) drawSideText("Nationality: ${data.personalDetails.nationality}")
        }

        // Right main column
        val nameL = staticLayout(
            data.fullName.trim().ifEmpty { "CANDIDATE NAME" }.uppercase(),
            mainW,
            19.5f,
            accent,
            Typeface.create(bodyFamily, Typeface.BOLD),
        )
        drawLayout(writer.canvas, nameL, mainX, writer.y)
        writer.y += nameL.height + 3f

        if (data.postAppliedFor.trim().isNotEmpty()) {
            val postL = staticLayout(data.postAppliedFor.trim(), mainW, 10.8f, textDark, Typeface.create(bodyFamily, Typeface.BOLD))
            drawLayout(writer.canvas, postL, mainX, writer.y)
            writer.y += postL.height + 2f
        }
        if (data.tagline.trim().isNotEmpty()) {
            val tagL = staticLayout(data.tagline.trim(), mainW, 8.8f, textMuted, Typeface.create(bodyFamily, Typeface.ITALIC))
            drawLayout(writer.canvas, tagL, mainX, writer.y)
            writer.y += tagL.height + 6f
        }
        val divP = Paint().apply { color = accentMid; strokeWidth = 1.2f }
        writer.canvas.drawLine(mainX, writer.y, mainX + mainW, writer.y, divP)
        writer.y += 10f

        if (data.subjectsOrDomainFocus.trim().isNotEmpty()) {
            val fl = staticLayout(data.subjectsOrDomainFocus.trim(), mainW - 14f, 8.5f, accent, Typeface.create(bodyFamily, Typeface.BOLD))
            val r = RectF(mainX, writer.y, mainX + mainW, writer.y + fl.height + 10f)
            writer.canvas.drawRoundRect(r, 3f, 3f, Paint().apply { color = accentSoft })
            writer.canvas.drawRoundRect(r, 3f, 3f, Paint().apply { color = accentMid; style = Paint.Style.STROKE; strokeWidth = 0.7f })
            drawLayout(writer.canvas, fl, mainX + 7f, writer.y + 5f)
            writer.y += fl.height + 18f
        }

        if (data.careerObjective.trim().isNotEmpty()) {
            drawSectionHeader(writer, "EXECUTIVE SUMMARY", mainX, mainW, accent, accentSoft, accentMid, "twoColumnSidebar", bodyFamily, bodyFamily)
            val l = staticLayout(data.careerObjective.trim(), mainW, 9.1f, textDark, Typeface.create(bodyFamily, Typeface.NORMAL))
            writer.ensureSpace(l.height + 6f)
            drawLayout(writer.canvas, l, mainX, writer.y)
            writer.y += l.height + 10f
        }

        if (data.experiences.isNotEmpty()) {
            drawSectionHeader(writer, "EXPERIENCE", mainX, mainW, accent, accentSoft, accentMid, "twoColumnSidebar", bodyFamily, bodyFamily)
            for (exp in data.experiences) {
                drawExperienceItem(writer, exp, mainX, mainW, accent, textDark, textMuted, bodyFamily)
            }
        }

        if (data.education.isNotEmpty()) {
            drawSectionHeader(writer, "EDUCATION", mainX, mainW, accent, accentSoft, accentMid, "twoColumnSidebar", bodyFamily, bodyFamily)
            for (edu in data.education) {
                drawEducationRow(writer, edu, mainX, mainW, accent, textDark, textMuted, bodyFamily)
            }
            writer.y += 8f
        }

        if (data.achievements.isNotEmpty()) {
            drawSectionHeader(writer, "KEY ACHIEVEMENTS", mainX, mainW, accent, accentSoft, accentMid, "twoColumnSidebar", bodyFamily, bodyFamily)
            for (a in data.achievements) {
                drawBulletLine(writer, a, mainX, mainW, accent, textDark, bodyFamily)
            }
            writer.y += 6f
        }

        if (data.showDeclaration || data.showDateAndPlace) {
            drawSignOffBlock(writer, data, mainX, mainW, accent, borderLight, textDark, textMuted, sigBmp, bodyFamily)
        }

        writer.finish()
    }

    private fun drawSectionHeader(
        writer: PageCursor,
        title: String,
        x: Float,
        width: Float,
        accent: Int,
        accentSoft: Int,
        accentMid: Int,
        style: String,
        headingFamily: Typeface,
        bodyFamily: Typeface,
    ) {
        val shaded = style == "classicFormal" || style == "comprehensiveBio"
        val tf = Typeface.create(
            if (style == "academicExecutive" || style == "educatorTable") headingFamily else bodyFamily,
            Typeface.BOLD,
        )
        val layout = staticLayout(title, width - 12f, 9.8f, accent, tf)
        val h = layout.height + (if (shaded) 8f else 4f)
        writer.ensureSpace(h + 26f)

        if (shaded) {
            writer.canvas.drawRect(x, writer.y, x + width, writer.y + h, Paint().apply { color = accentSoft })
            writer.canvas.drawRect(x, writer.y, x + 3f, writer.y + h, Paint().apply { color = accent })
            drawLayout(writer.canvas, layout, x + 8f, writer.y + 4f)
        } else {
            drawLayout(writer.canvas, layout, x, writer.y)
            writer.canvas.drawLine(x, writer.y + layout.height + 2.5f, x + width, writer.y + layout.height + 2.5f, Paint().apply {
                color = accentMid
                strokeWidth = 1f
            })
        }
        writer.y += h + 6f
    }

    private fun drawExperienceItem(
        writer: PageCursor,
        exp: ExperienceEntry,
        x: Float,
        width: Float,
        accent: Int,
        textDark: Int,
        textMuted: Int,
        bodyFamily: Typeface,
    ) {
        val period = listOf(exp.startDate.trim(), exp.endDate.trim())
            .filter { it.isNotEmpty() }
            .joinToString(" – ")
        val orgLine = listOf(exp.organization.trim(), exp.location.trim())
            .filter { it.isNotEmpty() }
            .joinToString(", ")

        val periodPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accent
            textSize = 8.8f
            typeface = Typeface.create(bodyFamily, Typeface.BOLD)
        }
        val periodW = if (period.isNotEmpty()) periodPaint.measureText(period) + 8f else 0f
        val roleLayout = staticLayout(
            exp.jobTitle.trim().ifEmpty { "Role" },
            max(80f, width - periodW),
            9.8f,
            textDark,
            Typeface.create(bodyFamily, Typeface.BOLD),
        )
        val orgLayout = if (orgLine.isNotEmpty()) {
            staticLayout(orgLine, width, 8.9f, textMuted, Typeface.create(bodyFamily, Typeface.ITALIC))
        } else {
            null
        }
        val headerH = roleLayout.height + (orgLayout?.height ?: 0) + 6f
        writer.ensureSpace(headerH + 18f)

        drawLayout(writer.canvas, roleLayout, x, writer.y)
        if (period.isNotEmpty()) {
            writer.canvas.drawText(period, x + width - periodPaint.measureText(period), writer.y + 9.5f, periodPaint)
        }
        writer.y += roleLayout.height + 1.5f
        if (orgLayout != null) {
            drawLayout(writer.canvas, orgLayout, x, writer.y)
            writer.y += orgLayout.height + 3f
        }
        for (b in exp.bullets) {
            drawBulletLine(writer, b, x, width, accent, textDark, bodyFamily)
        }
        writer.y += 5f
    }

    private fun drawEducationTable(
        writer: PageCursor,
        list: List<EducationEntry>,
        x: Float,
        width: Float,
        accent: Int,
        borderLight: Int,
        textDark: Int,
        bodyFamily: Typeface,
    ) {
        val cols = floatArrayOf(
            width * 0.25f,
            width * 0.25f,
            width * 0.23f,
            width * 0.11f,
            width * 0.16f,
        )
        val headers = listOf("Degree / Qual.", "Institution", "Board / Univ.", "Year", "Score / Div")

        fun drawRow(cells: List<String>, isHeader: Boolean) {
            val layouts = cells.mapIndexed { idx, txt ->
                staticLayout(
                    txt,
                    cols[idx] - 10f,
                    8.3f,
                    if (isHeader) Color.WHITE else textDark,
                    Typeface.create(bodyFamily, if (isHeader || idx == 0) Typeface.BOLD else Typeface.NORMAL),
                )
            }
            val rowH = (layouts.maxOf { it.height } + 9f)
            writer.ensureSpace(rowH + 4f)
            val top = writer.y
            if (isHeader) {
                writer.canvas.drawRect(x, top, x + width, top + rowH, Paint().apply { color = accent })
            }
            val borderP = Paint().apply {
                color = borderLight
                style = Paint.Style.STROKE
                strokeWidth = 0.7f
            }
            var cx = x
            for (i in 0..4) {
                writer.canvas.drawRect(cx, top, cx + cols[i], top + rowH, borderP)
                drawLayout(writer.canvas, layouts[i], cx + 5f, top + 4.5f)
                cx += cols[i]
            }
            writer.y = top + rowH
        }

        drawRow(headers, true)
        for (e in list) {
            drawRow(listOf(e.degree, e.institution, e.boardOrUniversity, e.year, e.scoreOrDivision), false)
        }
    }

    private fun drawEducationRow(
        writer: PageCursor,
        edu: EducationEntry,
        x: Float,
        width: Float,
        accent: Int,
        textDark: Int,
        textMuted: Int,
        bodyFamily: Typeface,
    ) {
        val details = listOf(edu.institution.trim(), edu.boardOrUniversity.trim(), edu.scoreOrDivision.trim())
            .filter { it.isNotEmpty() }
            .joinToString("  •  ")
        val degL = staticLayout(edu.degree, width - 48f, 9.4f, textDark, Typeface.create(bodyFamily, Typeface.BOLD))
        val detL = if (details.isNotEmpty()) {
            staticLayout(details, width - 48f, 8.6f, textMuted, Typeface.create(bodyFamily, Typeface.NORMAL))
        } else {
            null
        }
        val h = degL.height + (detL?.height ?: 0) + 5f
        writer.ensureSpace(h)
        drawLayout(writer.canvas, degL, x, writer.y)
        if (edu.year.trim().isNotEmpty()) {
            val yp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = accent
                textSize = 8.8f
                typeface = Typeface.create(bodyFamily, Typeface.BOLD)
            }
            writer.canvas.drawText(edu.year.trim(), x + width - yp.measureText(edu.year.trim()), writer.y + 9.5f, yp)
        }
        writer.y += degL.height + 1f
        if (detL != null) {
            drawLayout(writer.canvas, detL, x, writer.y)
            writer.y += detL.height
        }
        writer.y += 4f
    }

    private fun drawSkillChips(
        writer: PageCursor,
        skills: List<String>,
        x: Float,
        width: Float,
        accent: Int,
        accentSoft: Int,
        accentMid: Int,
        bodyFamily: Typeface,
    ) {
        val tp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accent
            textSize = 8.3f
            typeface = Typeface.create(bodyFamily, Typeface.BOLD)
        }
        val bgP = Paint().apply { color = accentSoft }
        val bdP = Paint().apply { color = accentMid; style = Paint.Style.STROKE; strokeWidth = 0.7f }
        var cx = x
        val chipH = 18f
        val gap = 6f
        writer.ensureSpace(chipH + 4f)
        for (skill in skills) {
            val tw = tp.measureText(skill)
            val cw = min(width, tw + 14f)
            if (cx + cw > x + width) {
                cx = x
                writer.y += chipH + 5f
                writer.ensureSpace(chipH + 4f)
            }
            val rect = RectF(cx, writer.y, cx + cw, writer.y + chipH)
            writer.canvas.drawRoundRect(rect, 3f, 3f, bgP)
            writer.canvas.drawRoundRect(rect, 3f, 3f, bdP)
            writer.canvas.drawText(skill, cx + 7f, writer.y + 12.2f, tp)
            cx += cw + gap
        }
        writer.y += chipH + 4f
    }

    private fun drawTwoColumnBullets(
        writer: PageCursor,
        items: List<String>,
        x: Float,
        width: Float,
        accent: Int,
        textDark: Int,
        bodyFamily: Typeface,
    ) {
        val colW = (width - 14f) / 2f
        val half = (items.size + 1) / 2
        val left = items.take(half)
        val right = items.drop(half)
        for (i in left.indices) {
            val lLayout = staticLayout(left[i], colW - 10f, 8.9f, textDark, Typeface.create(bodyFamily, Typeface.NORMAL))
            val rLayout = if (i < right.size) {
                staticLayout(right[i], colW - 10f, 8.9f, textDark, Typeface.create(bodyFamily, Typeface.NORMAL))
            } else {
                null
            }
            val rowH = max(lLayout.height, rLayout?.height ?: 0) + 3.5f
            writer.ensureSpace(rowH)
            val bp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = accent
                textSize = 9.5f
                typeface = Typeface.create(bodyFamily, Typeface.BOLD)
            }
            writer.canvas.drawText("•", x + 1f, writer.y + 9.2f, bp)
            drawLayout(writer.canvas, lLayout, x + 10f, writer.y)
            if (rLayout != null) {
                val rx = x + colW + 14f
                writer.canvas.drawText("•", rx + 1f, writer.y + 9.2f, bp)
                drawLayout(writer.canvas, rLayout, rx + 10f, writer.y)
            }
            writer.y += rowH
        }
    }

    private fun drawPersonalDetailsTable(
        writer: PageCursor,
        p: PersonalDetails,
        x: Float,
        width: Float,
        accentSoft: Int,
        borderLight: Int,
        textDark: Int,
        bodyFamily: Typeface,
    ) {
        val rows = mutableListOf<Pair<String, String>>()
        if (p.fatherOrSpouseName.isNotBlank()) rows.add("Father's / Spouse's Name" to p.fatherOrSpouseName.trim())
        if (p.dateOfBirth.isNotBlank()) rows.add("Date of Birth" to p.dateOfBirth.trim())
        if (p.gender.isNotBlank()) rows.add("Gender" to p.gender.trim())
        if (p.maritalStatus.isNotBlank()) rows.add("Marital Status" to p.maritalStatus.trim())
        if (p.nationality.isNotBlank()) rows.add("Nationality" to p.nationality.trim())
        if (p.languagesKnown.isNotBlank()) rows.add("Languages Known" to p.languagesKnown.trim())

        val kW = width * 0.35f
        val vW = width - kW
        val borderP = Paint().apply { color = borderLight; style = Paint.Style.STROKE; strokeWidth = 0.7f }
        val bgP = Paint().apply { color = accentSoft }

        for ((k, v) in rows) {
            val kL = staticLayout(k, kW - 14f, 8.6f, textDark, Typeface.create(bodyFamily, Typeface.BOLD))
            val vL = staticLayout(v, vW - 14f, 8.6f, textDark, Typeface.create(bodyFamily, Typeface.NORMAL))
            val rowH = max(kL.height, vL.height) + 8f
            writer.ensureSpace(rowH)
            val top = writer.y
            writer.canvas.drawRect(x, top, x + kW, top + rowH, bgP)
            writer.canvas.drawRect(x, top, x + kW, top + rowH, borderP)
            writer.canvas.drawRect(x + kW, top, x + width, top + rowH, borderP)
            drawLayout(writer.canvas, kL, x + 7f, top + 4f)
            drawLayout(writer.canvas, vL, x + kW + 7f, top + 4f)
            writer.y = top + rowH
        }
    }

    private fun drawSignOffBlock(
        writer: PageCursor,
        data: ResumeModel,
        x: Float,
        width: Float,
        accent: Int,
        borderLight: Int,
        textDark: Int,
        textMuted: Int,
        sigBmp: Bitmap?,
        bodyFamily: Typeface,
    ) {
        val declTitleL = if (data.showDeclaration && data.declarationText.trim().isNotEmpty()) {
            staticLayout("DECLARATION", width, 9.2f, accent, Typeface.create(bodyFamily, Typeface.BOLD))
        } else {
            null
        }
        val declBodyL = if (declTitleL != null) {
            staticLayout(data.declarationText.trim(), width, 8.8f, textDark, Typeface.create(bodyFamily, Typeface.ITALIC))
        } else {
            null
        }

        val blockH = (declTitleL?.height ?: 0) + (declBodyL?.height ?: 0) + (if (data.showDateAndPlace) 68f else 0f) + 18f
        writer.ensureSpace(blockH)

        writer.y += 4f
        writer.canvas.drawLine(x, writer.y, x + width, writer.y, Paint().apply { color = borderLight; strokeWidth = 0.8f })
        writer.y += 8f

        if (declTitleL != null && declBodyL != null) {
            drawLayout(writer.canvas, declTitleL, x, writer.y)
            writer.y += declTitleL.height + 3f
            drawLayout(writer.canvas, declBodyL, x, writer.y)
            writer.y += declBodyL.height + 14f
        }

        if (data.showDateAndPlace) {
            val placeValue = data.effectivePlace.ifEmpty { "________________" }
            val infoPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = textDark
                textSize = 9.2f
                typeface = Typeface.create(bodyFamily, Typeface.BOLD)
            }
            val mutedPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = textMuted
                textSize = 7.8f
                typeface = Typeface.create(bodyFamily, Typeface.NORMAL)
            }

            val rowTop = writer.y
            val sigLineW = 142f
            val sigRightX = x + width

            if (sigBmp != null) {
                val maxH = 26f
                val maxW = 110f
                val scale = min(maxW / sigBmp.width, maxH / sigBmp.height)
                val dw = sigBmp.width * scale
                val dh = sigBmp.height * scale
                val dst = RectF(sigRightX - sigLineW / 2f - dw / 2f, rowTop, sigRightX - sigLineW / 2f + dw / 2f, rowTop + dh)
                writer.canvas.drawBitmap(sigBmp, null, dst, Paint(Paint.FILTER_BITMAP_FLAG))
            }

            val lineY = rowTop + 30f
            writer.canvas.drawText("Date: ${data.effectiveDate}", x, lineY - 12f, infoPaint)
            writer.canvas.drawText("Place: $placeValue", x, lineY + 4f, infoPaint)

            writer.canvas.drawLine(sigRightX - sigLineW, lineY, sigRightX, lineY, Paint().apply {
                color = textMuted
                strokeWidth = 0.8f
            })
            val sigName = data.effectiveSignatureName
            val sw = infoPaint.measureText(sigName)
            writer.canvas.drawText(sigName, sigRightX - sigLineW / 2f - sw / 2f, lineY + 11f, infoPaint)
            val sub = "(Signature)"
            val subW = mutedPaint.measureText(sub)
            writer.canvas.drawText(sub, sigRightX - sigLineW / 2f - subW / 2f, lineY + 21f, mutedPaint)

            writer.y = lineY + 28f
        }
    }

    private fun drawBulletLine(
        writer: PageCursor,
        text: String,
        x: Float,
        width: Float,
        accent: Int,
        textDark: Int,
        bodyFamily: Typeface,
    ) {
        val layout = staticLayout(text.trim(), width - 12f, 9.0f, textDark, Typeface.create(bodyFamily, Typeface.NORMAL))
        writer.ensureSpace(layout.height + 3f)
        val bp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accent
            textSize = 9.5f
            typeface = Typeface.create(bodyFamily, Typeface.BOLD)
        }
        writer.canvas.drawText("•", x + 2f, writer.y + 9.2f, bp)
        drawLayout(writer.canvas, layout, x + 11f, writer.y)
        writer.y += layout.height + 2.8f
    }

    private fun drawPhotoFrame(
        canvas: Canvas,
        rect: RectF,
        photo: Bitmap?,
        shape: String,
        borderColor: Int,
        placeholderBg: Int,
        placeholderText: Int,
    ) {
        val effRect = if (shape == "circle") {
            RectF(rect.left, rect.top, rect.right, rect.top + rect.width())
        } else {
            rect
        }
        val radius = when (shape) {
            "circle" -> effRect.width() / 2f
            "rounded" -> 8f
            else -> 2f
        }

        if (photo != null) {
            canvas.save()
            val clipPath = Path().apply { addRoundRect(effRect, radius, radius, Path.Direction.CW) }
            canvas.clipPath(clipPath)

            val srcAspect = photo.width.toFloat() / photo.height.toFloat()
            val dstAspect = effRect.width() / effRect.height()
            val srcRect = if (srcAspect > dstAspect) {
                val cw = (photo.height * dstAspect).toInt()
                val left = (photo.width - cw) / 2
                Rect(left, 0, left + cw, photo.height)
            } else {
                val ch = (photo.width / dstAspect).toInt()
                val top = (photo.height - ch) / 3
                Rect(0, top, photo.width, top + ch)
            }
            canvas.drawBitmap(photo, srcRect, effRect, Paint(Paint.FILTER_BITMAP_FLAG))
            canvas.restore()

            val bp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = borderColor
                style = Paint.Style.STROKE
                strokeWidth = 1.2f
            }
            canvas.drawRoundRect(effRect, radius, radius, bp)
        } else {
            canvas.drawRoundRect(effRect, radius, radius, Paint().apply { color = placeholderBg })
            val dashed = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = borderColor
                style = Paint.Style.STROKE
                strokeWidth = 0.9f
                pathEffect = DashPathEffect(floatArrayOf(4f, 3f), 0f)
            }
            canvas.drawRoundRect(effRect, radius, radius, dashed)
            val tp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = placeholderText
                textSize = 7.5f
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                textAlign = Paint.Align.CENTER
            }
            val cx = effRect.centerX()
            val cy = effRect.centerY()
            canvas.drawText("PASSPORT", cx, cy - 2f, tp)
            canvas.drawText("PHOTO", cx, cy + 8f, tp)
        }
    }

    private fun staticLayout(
        text: String,
        maxWidth: Float,
        textSize: Float,
        color: Int,
        tf: Typeface,
    ): StaticLayout {
        val tp = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = color
            this.textSize = textSize
            typeface = tf
        }
        val w = max(20, maxWidth.toInt())
        return StaticLayout.Builder.obtain(text, 0, text.length, tp, w)
            .setAlignment(Layout.Alignment.ALIGN_NORMAL)
            .setLineSpacing(1.5f, 1.12f)
            .setIncludePad(false)
            .build()
    }

    private fun drawLayout(canvas: Canvas, layout: StaticLayout, x: Float, y: Float) {
        canvas.save()
        canvas.translate(x, y)
        layout.draw(canvas)
        canvas.restore()
    }

    private fun parseHexColor(hex6: String, fallback: Int): Int {
        return try {
            Color.parseColor("#$hex6")
        } catch (_: Exception) {
            fallback
        }
    }

    private fun tintColor(argb: Int, factorToWhite: Float): Int {
        val r = Color.red(argb)
        val g = Color.green(argb)
        val b = Color.blue(argb)
        val nr = (r + (255 - r) * factorToWhite).toInt().coerceIn(0, 255)
        val ng = (g + (255 - g) * factorToWhite).toInt().coerceIn(0, 255)
        val nb = (b + (255 - b) * factorToWhite).toInt().coerceIn(0, 255)
        return Color.rgb(nr, ng, nb)
    }

    private class PageCursor(
        private val doc: PdfDocument,
        private val pageW: Int,
        private val pageH: Int,
        private val marginBottom: Float,
        private val onNewPage: (Canvas, Int) -> Unit,
    ) {
        private var currentPage: PdfDocument.Page? = null
        var pageNum = 0
            private set
        var y = 0f
        val canvas: Canvas
            get() = currentPage!!.canvas

        fun startNewPage(topY: Float = MARGIN_TOP) {
            currentPage?.let { doc.finishPage(it) }
            pageNum++
            val info = PdfDocument.PageInfo.Builder(pageW, pageH, pageNum).create()
            currentPage = doc.startPage(info)
            onNewPage(currentPage!!.canvas, pageNum)
            y = topY
        }

        fun ensureSpace(neededHeight: Float) {
            if (y + neededHeight > pageH - marginBottom) {
                startNewPage(MARGIN_TOP)
            }
        }

        fun finish() {
            currentPage?.let { doc.finishPage(it) }
            currentPage = null
        }
    }
}
