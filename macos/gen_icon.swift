import Cocoa

let size = 1024
let rep = NSBitmapImageRep(
    bitmapDataPlanes: nil,
    pixelsWide: size,
    pixelsHigh: size,
    bitsPerSample: 8,
    samplesPerPixel: 4,
    hasAlpha: true,
    isPlanar: false,
    colorSpaceName: .deviceRGB,
    bytesPerRow: 0,
    bitsPerPixel: 0
)!

NSGraphicsContext.saveGraphicsState()
let ctx = NSGraphicsContext(bitmapImageRep: rep)!
NSGraphicsContext.current = ctx

let cg = ctx.cgContext
let rect = CGRect(x: 64, y: 64, width: 896, height: 896)
let squircle = CGPath(roundedRect: rect, cornerWidth: 205, cornerHeight: 205, transform: nil)

// Clip to squircle for gradient fill
cg.saveGState()
cg.addPath(squircle)
cg.clip()

let colorSpace = CGColorSpaceCreateDeviceRGB()
let bgColors = [
    CGColor(red: 0.082, green: 0.110, blue: 0.188, alpha: 1.0), // #151c30
    CGColor(red: 0.035, green: 0.043, blue: 0.075, alpha: 1.0), // #090b13
] as CFArray
let bgGradient = CGGradient(colorsSpace: colorSpace, colors: bgColors, locations: [0.0, 1.0])!
cg.drawLinearGradient(
    bgGradient,
    start: CGPoint(x: 512, y: 960),
    end: CGPoint(x: 512, y: 64),
    options: []
)

// Subtle radial spotlight behind emblem
let glowColors = [
    CGColor(red: 0.23, green: 0.51, blue: 0.96, alpha: 0.22),
    CGColor(red: 0.23, green: 0.51, blue: 0.96, alpha: 0.0),
] as CFArray
let glowGrad = CGGradient(colorsSpace: colorSpace, colors: glowColors, locations: [0.0, 1.0])!
cg.drawRadialGradient(
    glowGrad,
    startCenter: CGPoint(x: 512, y: 520),
    startRadius: 20,
    endCenter: CGPoint(x: 512, y: 520),
    endRadius: 380,
    options: []
)
cg.restoreGState()

// Crisp outer border
cg.addPath(squircle)
cg.setStrokeColor(CGColor(red: 0.35, green: 0.45, blue: 0.65, alpha: 0.35))
cg.setLineWidth(10)
cg.strokePath()

// Subtle orbital ring
let orbitRect = CGRect(x: 272, y: 272, width: 480, height: 480)
cg.setStrokeColor(CGColor(red: 0.40, green: 0.55, blue: 0.85, alpha: 0.16))
cg.setLineWidth(6)
cg.strokeEllipse(in: orbitRect)

// Constellation points (Central hub + 3 spatial nodes)
let hub = CGPoint(x: 470, y: 500)
let topNode = CGPoint(x: 640, y: 710)
let rightNode = CGPoint(x: 720, y: 420)
let bottomNode = CGPoint(x: 330, y: 310)

// Curved Bezier connectors
func drawCurve(from a: CGPoint, to b: CGPoint, ctrl: CGPoint, r: CGFloat, g: CGFloat, b blue: CGFloat) {
    cg.move(to: a)
    cg.addQuadCurve(to: b, control: ctrl)
    cg.setStrokeColor(CGColor(red: r, green: g, blue: blue, alpha: 0.72))
    cg.setLineWidth(18)
    cg.setLineCap(.round)
    cg.strokePath()
}

drawCurve(from: hub, to: topNode, ctrl: CGPoint(x: 500, y: 660), r: 0.22, g: 0.74, b: 0.97)
drawCurve(from: hub, to: rightNode, ctrl: CGPoint(x: 615, y: 510), r: 0.38, g: 0.52, b: 0.98)
drawCurve(from: hub, to: bottomNode, ctrl: CGPoint(x: 360, y: 450), r: 0.55, g: 0.42, b: 0.96)

func drawSolidNode(center: CGPoint, radius: CGFloat, r: CGFloat, g: CGFloat, b: CGFloat, ring: Bool = false) {
    let c = CGRect(x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2)
    cg.setFillColor(CGColor(red: r, green: g, blue: b, alpha: 1.0))
    cg.fillEllipse(in: c)
    if ring {
        let outer = CGRect(x: center.x - radius - 18, y: center.y - radius - 18, width: (radius + 18) * 2, height: (radius + 18) * 2)
        cg.setStrokeColor(CGColor(red: r, green: g, blue: b, alpha: 0.35))
        cg.setLineWidth(10)
        cg.strokeEllipse(in: outer)
    }
}

drawSolidNode(center: topNode, radius: 44, r: 0.22, g: 0.74, b: 0.97)    // Sky cyan
drawSolidNode(center: rightNode, radius: 40, r: 0.39, g: 0.40, b: 0.95)  // Indigo
drawSolidNode(center: bottomNode, radius: 42, r: 0.66, g: 0.33, b: 0.97) // Violet
drawSolidNode(center: hub, radius: 66, r: 0.23, g: 0.51, b: 0.96, ring: true) // Core blue hub

// Tiny white inner dot in hub
let coreDot = CGRect(x: hub.x - 18, y: hub.y - 18, width: 36, height: 36)
cg.setFillColor(CGColor(red: 0.95, green: 0.98, blue: 1.0, alpha: 0.95))
cg.fillEllipse(in: coreDot)

NSGraphicsContext.restoreGraphicsState()

let pngData = rep.representation(using: .png, properties: [:])!
try! pngData.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
