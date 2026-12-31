#Requires AutoHotkey v2.0
#SingleInstance Force
; Lightning layouts by De Wet Luus: Lightning (writing) and Lightning Code (coding).
; Click the H in the tray: on/off.  Ctrl+CapsLock: on/off.  Ctrl+Shift+CapsLock: switch layout.
; Lightning Code symbols: hold Right Alt + key.
A_HotkeyInterval := 0
A_MaxHotkeysPerInterval := 10000
KeyHistory 0
ListLines False
ProcessSetPriority "High"

ini := A_AppData "\Lightning.ini"
lnk := A_Startup "\Lightning.lnk"
fromStartup := A_Args.Length && A_Args[1] = "startup"
Layout := IniRead(ini, "options", "layout", "L")      ; L = Lightning, C = Lightning Code
On := !fromStartup
Mode := On ? Layout : ""

badge := Gui("+AlwaysOnTop -Caption +ToolWindow +E0x08000000")
badge.SetFont("s10 bold", "Segoe UI")
txt := badge.AddText("w150 Center cWhite", "")
txt.OnEvent("Click", (*) => Toggle())

A_TrayMenu.Delete()
A_TrayMenu.Add("On/off (click the H)", (*) => Toggle())
A_TrayMenu.Add("Lightning (writing)", (*) => SetLayout("L"))
A_TrayMenu.Add("Lightning Code (coding)", (*) => SetLayout("C"))
A_TrayMenu.Add()
A_TrayMenu.Add("Start with Windows", (*) => ToggleStartup())
A_TrayMenu.Add()
A_TrayMenu.Add("Exit", (*) => ExitApp())
A_TrayMenu.Default := "On/off (click the H)"
A_TrayMenu.ClickCount := 1

startup := IniRead(ini, "options", "startup", "1") = "1"
ApplyStartup()
Update(false)

^CapsLock::Toggle()
^+CapsLock::SetLayout(Layout = "L" ? "C" : "L")

Toggle() {
    global On, Mode, Layout
    On := !On
    Mode := On ? Layout : ""
    Update(true)
}

SetLayout(l) {
    global Layout, On, Mode, ini
    Layout := l
    IniWrite(l, ini, "options", "layout")
    On := true
    Mode := l
    Update(true)
}

Update(announce) {
    global On, Layout, badge, txt
    name := Layout = "C" ? "Lightning Code" : "Lightning"
    A_TrayMenu.Uncheck("Lightning (writing)"), A_TrayMenu.Uncheck("Lightning Code (coding)")
    A_TrayMenu.Check(Layout = "C" ? "Lightning Code (coding)" : "Lightning (writing)")
    badge.BackColor := On ? (Layout = "C" ? "2F6FDB" : "00A862") : "555A63"
    txt.Value := On ? name " ON" : "QWERTY"
    A_IconTip := name ": " (On ? "ON" : "OFF") " - click to switch"
    if On || announce
        badge.Show("NoActivate x" (A_ScreenWidth - 180) " y" (A_ScreenHeight - 100) " AutoSize")
    if !On && announce
        SetTimer(HideIfOff, -1500)
    else if !On
        badge.Hide()
}

HideIfOff() {
    global On, badge
    if !On
        badge.Hide()
}

ToggleStartup() {
    global startup, ini
    startup := !startup
    IniWrite(startup ? "1" : "0", ini, "options", "startup")
    ApplyStartup()
}

ApplyStartup() {
    global startup, lnk
    if startup {
        FileCreateShortcut(A_ScriptFullPath, lnk, A_ScriptDir, "startup", "Lightning keyboard layouts")
        A_TrayMenu.Check("Start with Windows")
    } else {
        if FileExist(lnk)
            FileDelete(lnk)
        A_TrayMenu.Uncheck("Start with Windows")
    }
}

#HotIf Mode = "L"
SC010::x
SC011::vkBE
SC012::u
SC013::f
SC014::q
SC015::v
SC016::k
SC017::c
SC018::p
SC019::w
SC01E::o
SC01F::a
SC020::e
SC021::n
SC022::l
SC023::d
SC024::t
SC025::s
SC026::i
SC027::r
SC02C::vkBF
SC02D::vkBC
SC02E::vkDE
SC02F::h
SC030::z
SC031::g
SC032::m
SC033::b
SC034::y
SC035::j
SC028::vkBA

#HotIf Mode = "C"
SC010::x
SC011::SendText(GetKeyState("Shift") ? "-" : "_")
SC012::u
SC013::f
SC014::q
SC015::v
SC016::k
SC017::c
SC018::p
SC019::w
SC01E::o
SC01F::a
SC020::e
SC021::n
SC022::l
SC023::d
SC024::t
SC025::s
SC026::i
SC027::r
SC02C::SendText(GetKeyState("Shift") ? ">" : ".")
SC02D::SendText(GetKeyState("Shift") ? "<" : ",")
SC02E::SendText(GetKeyState("Shift") ? "`"" : "'")
SC02F::h
SC030::z
SC031::g
SC032::m
SC033::b
SC034::y
SC035::j
SC028::SendText(GetKeyState("Shift") ? ":" : "`;")
RAlt & SC010::SendText("<")
RAlt & SC011::SendText(">")
RAlt & SC012::SendText("[")
RAlt & SC013::SendText("]")
RAlt & SC014::SendText("&")
RAlt & SC015::SendText("@")
RAlt & SC016::SendText("#")
RAlt & SC017::SendText("*")
RAlt & SC018::SendText("/")
RAlt & SC019::SendText("%")
RAlt & SC01E::SendText("`;")
RAlt & SC01F::SendText(":")
RAlt & SC020::SendText("(")
RAlt & SC021::SendText(")")
RAlt & SC022::SendText("!")
RAlt & SC023::SendText("'")
RAlt & SC024::SendText("`"")
RAlt & SC025::SendText("=")
RAlt & SC026::SendText("-")
RAlt & SC027::SendText("+")
RAlt & SC02C::SendText("?")
RAlt & SC02D::SendText("~")
RAlt & SC02E::SendText("{")
RAlt & SC02F::SendText("}")
RAlt & SC030::SendText("|")
RAlt & SC031::SendText("``")
RAlt & SC032::SendText("$")
RAlt & SC033::SendText("^")
RAlt & SC034::SendText("\")
#HotIf
